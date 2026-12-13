"use client";

import { useRouter } from "next/navigation";
import { useContext, useEffect, useState, useRef } from "react";

import TimeBox from "../../components/TimeBox";
import Road from "../../components/Road";
import { FrameContext } from "../../components/PhoneFrame";

import { IoHomeOutline } from "react-icons/io5";
import { MdOutlineDirectionsBike } from "react-icons/md";

import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";

// ========================================
// 型定義
// ========================================

type TrueFalseQuestion = {
  type: "trueFalse";
  questionNumber: string;
  text: string;
  difficulty: string;
  category: string;
  answer: string;
  explanation: string;
  reference: string;
};

type MultipleChoiceQuestion = {
  type: "multipleChoice";
  category: string;
  difficulty: string;
  text: string;
  options: [string, string, string, string];
  correctAnswer: number;
  explanation: string;
  reference: string;
};

type Question = TrueFalseQuestion | MultipleChoiceQuestion;

type Answer = string | number | null;

type QuizResult = {
  questionNo: number;
  type: "trueFalse" | "multipleChoice";
  question: string;
  userAnswer: Answer;
  correctAnswer: string | number;
  isCorrect: boolean;
  options: string[];
  explanation: string;
  reference: string;
};

// ========================================
// メイン
// ========================================

export default function QuizPage() {
  const router = useRouter();
  const frameOn = useContext(FrameContext);
  const hour = new Date().getHours();

  const iconBottom = frameOn ? 30 : 66;

  // ========================================
  // UI設定
  // ========================================

  const CONTENT_WIDTH = 300;
  const CONTENT_TOP = 130;

  const BOX_WIDTH = 300;
  const BOX_HEIGHT = 260;

  const BUTTON_WIDTH = 140;
  const BUTTON_HEIGHT = 50;

  const COLUMN_GAP = 20;
  const ROW_GAP = 16;
  const CONTENT_GAP = 24;

  // ========================================
  // State
  // ========================================

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [answers, setAnswers] = useState<Answer[]>([]);
  const [language, setLanguage] = useState("日本語");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const savingRef = useRef(false);

  // ========================================
  // 問題読み込み
  // ========================================

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        let selectedLanguage = "日本語";

        const userStr = localStorage.getItem("user");

        if (userStr) {
          try {
            const user = JSON.parse(userStr);

            selectedLanguage =
              user?.language || "日本語";
          } catch (error) {
            console.error(
              "ユーザー情報取得エラー:",
              error
            );
          }
        }

        let response = await fetch(
          `/api/quiz/load?language=${encodeURIComponent(
            selectedLanguage
          )}`,
          {
            cache: "no-store",
          }
        );

        // 日本語へのフォールバック
        if (
          !response.ok &&
          selectedLanguage !== "日本語"
        ) {
          selectedLanguage = "日本語";

          response = await fetch(
            `/api/quiz/load?language=${encodeURIComponent(
              selectedLanguage
            )}`,
            {
              cache: "no-store",
            }
          );
        }

        if (!response.ok) {
          throw new Error("問題の読み込みに失敗しました");
        }

        const data = await response.json();

        if (
          !Array.isArray(data.questions) ||
          data.questions.length === 0
        ) {
          throw new Error("問題データがありません");
        }

        setLanguage(selectedLanguage);
        setQuestions(data.questions);

        setAnswers(
          new Array(data.questions.length).fill(null)
        );

      } catch (error) {
        console.error("問題読み込みエラー:", error);

        setError(
          error instanceof Error
            ? error.message
            : "エラーが発生しました"
        );

      } finally {
        setLoading(false);
      }
    };

    loadQuestions();
  }, []);

  // ========================================
  // 回答処理
  // ========================================

  const handleAnswer = async (value: string | number) => {
    if (savingRef.current) return;

    setSaveError("");

    const newAnswers = [...answers];

    newAnswers[currentIndex] = value;

    setAnswers(newAnswers);

    const isLastQuestion =
      currentIndex === questions.length - 1;

    // 次の問題へ
    if (!isLastQuestion) {
      setCurrentIndex(currentIndex + 1);
      return;
    }

    // ========================================
    // 最終問題
    // ========================================

    savingRef.current = true;
    setSaving(true);

    const uid = auth.currentUser?.uid;

    // 全問題の回答結果を生成
    const results: QuizResult[] = questions.map(
      (question, index) => {
        const correctAnswer =
          question.type === "trueFalse"
            ? question.answer
            : question.correctAnswer;

        const userAnswer = newAnswers[index] ?? null;

        return {
          questionNo: index + 1,
          type: question.type,
          question: question.text,

          userAnswer,
          correctAnswer,

          isCorrect: userAnswer === correctAnswer,

          options:
            question.type === "multipleChoice"
              ? question.options
              : [],

          explanation: question.explanation ?? "",
          reference: question.reference ?? "",
        };
      }
    );

    // 正解数
    const correctCount = results.filter(
      (result) => result.isCorrect
    ).length;

    // 正答率
    const accuracy = Math.round(
      (correctCount / questions.length) * 100
    );

    // JSON保存データ
    const quizResult = {
      uid: uid ?? null,
      language,
      totalQuestions: questions.length,
      correctCount,
      accuracy,
      answeredAt: new Date().toISOString(),
      results,
    };

    // ========================================
    // JSON保存
    // ========================================

    try {
      const response = await fetch(
        "/api/quiz/result",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(quizResult),
        }
      );

      if (!response.ok) {
        throw new Error(
          `JSON保存に失敗しました: ${response.status}`
        );
      }

      console.log("クイズ結果のJSON保存成功");

    } catch (error) {
      console.error("JSON保存エラー:", error);

      setSaveError(
        "保存に失敗しました。もう一度回答してください。"
      );

      savingRef.current = false;
      setSaving(false);

      return;
    }

    // ========================================
    // Firebase保存
    // ========================================

    try {
      if (uid) {
        await updateDoc(
          doc(db, "user", uid),
          {
            date: String(accuracy),
          }
        );

        console.log("Firebase保存成功");
      }

    } catch (error) {
      console.error("Firebase保存エラー:", error);
    }

    // ========================================
    // localStorage更新
    // ========================================

    try {
      const stored = localStorage.getItem("user");

      if (stored) {
        const user = JSON.parse(stored);

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...user,
            date: String(accuracy),
          })
        );
      }

    } catch (error) {
      console.error(
        "localStorage更新エラー:",
        error
      );
    }

    // 結果画面へ遷移
    router.push("/date");
  };

  // ========================================
  // 現在の問題
  // ========================================

  const currentQuestion = questions[currentIndex];

  // ========================================
  // 画面表示
  // ========================================

  return (
    <>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
        }}
      >
        <main
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            padding: 0,
            margin: 0,
            boxSizing: "border-box",
          }}
        >

          {/* 読み込み画面 */}

          {loading ? (
            <div className="status-container">
              <TimeBox
                hour={hour}
                width={300}
                height={100}
              >
                問題を読み込み中...
              </TimeBox>
            </div>

          ) : error || !currentQuestion ? (

            /* エラー画面 */

            <div className="status-container">
              <TimeBox
                hour={hour}
                width={300}
                height={100}
              >
                {error || "問題データがありません"}
              </TimeBox>

              <button
                type="button"
                className="error-button"
                onClick={() => router.push("/home")}
              >
                ホームに戻る
              </button>
            </div>

          ) : (
            <>
              {/* ========================================
                  問題数
              ======================================== */}

              <div
                style={{
                  position: "absolute",
                  top: CONTENT_TOP - 35,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: CONTENT_WIDTH,
                  textAlign: "right",
                  fontSize: 14,
                  color: "#333",
                }}
              >
                問題 {currentIndex + 1}/{questions.length}
              </div>

              {/* ========================================
                  クイズコンテンツ
              ======================================== */}

              <div
                style={{
                  position: "absolute",
                  top: CONTENT_TOP,
                  left: "50%",
                  transform: "translateX(-50%)",

                  width: CONTENT_WIDTH,

                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: CONTENT_GAP,

                  boxSizing: "border-box",
                }}
              >

                {/* 問題ボックス */}

                <TimeBox
                  hour={hour}
                  width={BOX_WIDTH}
                  height={BOX_HEIGHT}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",

                      fontSize: 16,
                      lineHeight: 1.6,

                      overflowY: "auto",
                      overflowWrap: "anywhere",

                      boxSizing: "border-box",
                      paddingRight: 4,
                    }}
                  >

                    {/* 問題文 */}

                    <div>
                      {currentQuestion.text}
                    </div>

                    {/* 4択問題 */}

                    {currentQuestion.type ===
                      "multipleChoice" && (
                      <div
                        style={{
                          marginTop: 16,
                        }}
                      >
                        {currentQuestion.options.map(
                          (option, index) => (
                            <div
                              key={index}
                              style={{
                                marginBottom: 8,
                              }}
                            >
                              {index + 1}．{option}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </TimeBox>

                {/* ========================================
                    回答ボタン
                ======================================== */}

                <div
                  style={{
                    display: "grid",

                    gridTemplateColumns:
                      `repeat(2, ${BUTTON_WIDTH}px)`,

                    columnGap: COLUMN_GAP,
                    rowGap: ROW_GAP,

                    width: CONTENT_WIDTH,

                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >

                  {/* 〇✕問題 */}

                  {currentQuestion.type ===
                  "trueFalse" ? (
                    <>
                      <button
                        type="button"
                        className="answer-button"
                        disabled={saving}
                        onClick={() =>
                          handleAnswer("〇")
                        }
                      >
                        〇
                      </button>

                      <button
                        type="button"
                        className="answer-button"
                        disabled={saving}
                        onClick={() =>
                          handleAnswer("✕")
                        }
                      >
                        ✕
                      </button>
                    </>

                  ) : (

                    /* 4択問題 */

                    currentQuestion.options.map(
                      (_, index) => (
                        <button
                          type="button"
                          key={index}
                          className="answer-button"
                          disabled={saving}
                          onClick={() =>
                            handleAnswer(index + 1)
                          }
                        >
                          {index + 1}
                        </button>
                      )
                    )
                  )}
                </div>

                {/* ========================================
                    保存状態
                ======================================== */}

                <div
                  aria-live="polite"
                  style={{
                    width: CONTENT_WIDTH,
                    textAlign: "center",
                    fontSize: 12,
                    marginTop: -12,
                  }}
                >
                  {saving && (
                    <span
                      style={{
                        color: "#333",
                      }}
                    >
                      回答結果を保存中...
                    </span>
                  )}

                  {saveError && (
                    <span
                      style={{
                        color: "#b91c1c",
                      }}
                    >
                      {saveError}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ========================================
              マイページボタン
          ======================================== */}

          <button
            type="button"
            aria-label="マイページ"
            className="navigation-button"
            disabled={saving}
            onClick={() => router.push("/mypage")}
            style={{
              position: "absolute",
              bottom: iconBottom,
              left: 16,
              zIndex: 101,
            }}
          >
            <MdOutlineDirectionsBike size={50} />
          </button>

          {/* ========================================
              ホームボタン
          ======================================== */}

          <button
            type="button"
            aria-label="ホーム"
            className="navigation-button"
            disabled={saving}
            onClick={() => router.push("/home")}
            style={{
              position: "absolute",
              bottom: iconBottom,
              right: 16,
              zIndex: 101,
            }}
          >
            <IoHomeOutline size={50} />
          </button>

        </main>

        {/* フレーム内の道路 */}

        {frameOn && (
          <Road insideFrame={true} />
        )}

      </div>

      {/* フレーム外の道路 */}

      {!frameOn && (
        <Road insideFrame={false} />
      )}

      {/* ========================================
          CSS
      ======================================== */}

      <style jsx>{`
        .answer-button {
          width: ${BUTTON_WIDTH}px;
          height: ${BUTTON_HEIGHT}px;

          min-width: 0;
          padding: 0;
          margin: 0;

          box-sizing: border-box;

          display: flex;
          align-items: center;
          justify-content: center;

          background: rgba(175, 238, 238, 0.5);
          color: #fff;

          border-radius: 24px;
          border: 2px solid #fff;

          font-size: 18px;
          font-weight: bold;

          cursor: pointer;
          user-select: none;

          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;

          transition:
            transform 0.15s ease,
            filter 0.15s ease,
            opacity 0.15s ease;
        }

        @media (hover: hover) {
          .answer-button:hover:not(:disabled) {
            filter: brightness(1.08);
          }
        }

        .answer-button:active:not(:disabled) {
          transform: scale(0.93);
          filter: brightness(0.85);
        }

        .answer-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .navigation-button {
          width: 50px;
          height: 50px;

          display: flex;
          align-items: center;
          justify-content: center;

          background: transparent;
          border: none;

          padding: 0;
          margin: 0;

          cursor: pointer;

          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;

          transition: transform 0.15s ease;
        }

        .navigation-button:active:not(:disabled) {
          transform: scale(0.9);
        }

        .navigation-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .status-container {
          position: absolute;
          top: 50%;
          left: 50%;

          transform: translate(-50%, -50%);

          display: flex;
          flex-direction: column;
          align-items: center;

          gap: 20px;
          width: 300px;
        }

        .error-button {
          width: 200px;
          height: 50px;

          background: #007aff;
          color: #fff;

          border: none;
          border-radius: 8px;

          font-size: 16px;
          font-weight: bold;

          cursor: pointer;

          transition: transform 0.15s ease;
        }

        .error-button:active {
          transform: scale(0.93);
        }

        @media (prefers-reduced-motion: reduce) {
          .answer-button,
          .navigation-button,
          .error-button {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}