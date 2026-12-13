"use client";

import { useRouter } from "next/navigation";
import { useContext, useEffect, useState } from "react";

import Road from "../../components/Road";
import { FrameContext } from "../../components/PhoneFrame";
import { getTimeBoxColor } from "../../components/TimeBox";

import { IoHomeOutline } from "react-icons/io5";
import { MdOutlineDirectionsBike } from "react-icons/md";

type QuizResult = {
  questionNo: number;
  userAnswer: string | number | null;
  correctAnswer: string | number | null;
  question: string;
  explanation: string;
  reference: string;
  options?: string[];
};

export default function SetumeiPage() {
  const router = useRouter();
  const frameOn = useContext(FrameContext);
  const hour = new Date().getHours();

  const iconBottom = frameOn ? 30 : 66;

  // 固定サイズ設定
  const CONTENT_WIDTH = 300;
  const CONTENT_TOP = 96;

  const HEADER_HEIGHT = 44;
  const ROW_HEIGHT = 44;

  const [results, setResults] = useState<QuizResult[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // JSONからクイズ結果を取得
  useEffect(() => {
    const controller = new AbortController();
    const loadResults = async () => {
      try {
        const response = await fetch("/api/quiz/result", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`解答結果の取得に失敗しました: ${response.status}`);
        }
        const data = await response.json();
        if (!Array.isArray(data.results)) {
          throw new Error("解答データの形式が正しくありません");
        }
        if (!controller.signal.aborted) setResults(data.results);
      } catch (e) {
        if (controller.signal.aborted) return;
        console.error("解答結果の取得に失敗しました", e);
        setError("解答結果の取得に失敗しました");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    loadResults();
    return () => controller.abort();
  }, []);

  // 解説画面への遷移
  const handleExplanation = (questionNo: number) => {
    router.push(`/setumeishosai?no=${questionNo}`);
  };

  // 10問分の表示データを作成
  const rows = Array.from({ length: 10 }, (_, index) => {
    const questionNo = index + 1;

    return {
      questionNo,
      result: results.find(
        (item) => item.questionNo === questionNo
      ),
    };
  });

  return (
    <>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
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
          {/* 画面タイトル */}
          <h1
            style={{
              position: "absolute",
              top: 30,
              left: "50%",
              transform: "translateX(-50%)",
              width: CONTENT_WIDTH,
              margin: 0,
              fontSize: 28,
              fontWeight: "bold",
              color: "#111",
            }}
          >
            解答一覧
          </h1>

          {/* メインコンテンツ */}
          <div
            style={{
              position: "absolute",
              top: CONTENT_TOP,
              left: "50%",
              transform: "translateX(-50%)",
              width: CONTENT_WIDTH,
              boxSizing: "border-box",
            }}
          >
            {/* 解答一覧テーブル */}
            <div
              style={{
                width: CONTENT_WIDTH,
                background: getTimeBoxColor(hour),
                borderRadius: 10,
                overflow: "hidden",
                boxSizing: "border-box",
              }}
            >
              <table
                style={{
                  width: "100%",
                  tableLayout: "fixed",
                  borderCollapse: "collapse",
                  textAlign: "center",
                  color: "#222",
                }}
              >
                {/* 列の幅を固定 */}
                <colgroup>
                  <col style={{ width: 80 }} />
                  <col style={{ width: 120 }} />
                  <col style={{ width: 100 }} />
                </colgroup>

                {/* テーブルヘッダー */}
                <thead>
                  <tr
                    style={{
                      height: HEADER_HEIGHT,
                      background: "rgba(255,255,255,0.25)",
                      fontSize: 14,
                      fontWeight: "bold",
                    }}
                  >
                    <th scope="col">問題No</th>
                    <th scope="col">自分の回答</th>
                    <th scope="col">模範解答</th>
                  </tr>
                </thead>

                {/* テーブル本体 */}
                <tbody>
                  {rows.map(({ questionNo, result }) => {
                    const hasAnswer =
                      result?.userAnswer != null;

                    const isCorrect =
                      hasAnswer &&
                      result?.userAnswer ===
                        result?.correctAnswer;

                    return (
                      <tr
                        key={questionNo}
                        className="answer-row"
                        onClick={() => {
                          if (result) {
                            handleExplanation(questionNo);
                          }
                        }}
                        style={{
                          height: ROW_HEIGHT,
                          cursor: result
                            ? "pointer"
                            : "default",
                          fontSize: 16,
                        }}
                      >
                        {/* 問題No */}
                        <td>
                          {result ? (
                            <button
                              type="button"
                              className="question-link"
                              aria-label={`問題${questionNo}の解説を見る`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleExplanation(questionNo);
                              }}
                            >
                              {questionNo}
                            </button>
                          ) : (
                            questionNo
                          )}
                        </td>

                        {/* 自分の回答 */}
                        <td
                          style={{
                            fontSize: 18,
                            fontWeight: "bold",
                            color: !hasAnswer
                              ? "#222"
                              : isCorrect
                                ? "#166534"
                                : "#b91c1c",
                          }}
                        >
                          {result?.userAnswer ?? ""}
                        </td>

                        {/* 模範解答 */}
                        <td
                          style={{
                            position: "relative",
                            fontSize: 18,
                            paddingRight: 14,
                          }}
                        >
                          {result?.correctAnswer ?? ""}

                          {result && (
                            <span
                              style={{
                                position: "absolute",
                                right: 8,
                                top: "50%",
                                transform: "translateY(-50%)",
                                fontSize: 18,
                                color: "#475569",
                              }}
                            >
                              ›
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 操作説明 */}
            <p
              style={{
                margin: "12px 0 0",
                textAlign: "center",
                fontSize: 12,
                color: "#334155",
              }}
            >
              {loading
                ? "解答データを読み込み中..."
                : error
                  ? error
                  : results.length > 0
                    ? "問題をタップすると解説を表示します"
                    : "解答データがありません"}
            </p>
          </div>

          {/* ホームボタン */}
          <button
            type="button"
            className="navigation-button"
            onClick={() => router.push("/home")}
            aria-label="ホーム画面へ移動"
            style={{
              position: "absolute",
              right: 16,
              bottom: iconBottom,
              width: 50,
              height: 50,
              background: "transparent",
              border: "none",
              padding: 0,
              margin: 0,
              cursor: "pointer",
              zIndex: 101,
            }}
          >
            <IoHomeOutline size={50} />
          </button>

          {/* マイページボタン */}
          <button
            type="button"
            className="navigation-button"
            onClick={() => router.push("/mypage")}
            aria-label="マイページへ移動"
            style={{
              position: "absolute",
              left: 16,
              bottom: iconBottom,
              width: 50,
              height: 50,
              background: "transparent",
              border: "none",
              padding: 0,
              margin: 0,
              cursor: "pointer",
              zIndex: 101,
            }}
          >
            <MdOutlineDirectionsBike size={50} />
          </button>
        </main>

        {frameOn && <Road insideFrame={true} />}
      </div>

      {!frameOn && <Road insideFrame={false} />}

      <style jsx>{`
        th,
        td {
          box-sizing: border-box;
          padding: 0;
          vertical-align: middle;
          border-bottom: 1px solid rgba(255, 255, 255, 0.6);
        }

        th:not(:last-child),
        td:not(:last-child) {
          border-right: 1px solid rgba(255, 255, 255, 0.6);
        }

        tbody tr:last-child td {
          border-bottom: none;
        }

        .answer-row {
          transition:
            background 0.15s ease,
            opacity 0.15s ease;

          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        .answer-row:active {
          background: rgba(255, 255, 255, 0.35);
          opacity: 0.8;
        }

        @media (hover: hover) {
          .answer-row:hover {
            background: rgba(255, 255, 255, 0.2);
          }
        }

        .question-link {
          width: 100%;
          height: 44px;
          background: transparent;
          border: none;
          padding: 0;
          font: inherit;
          color: inherit;
          cursor: pointer;
        }

        .navigation-button {
          transition: transform 0.15s ease;
          touch-action: manipulation;
        }

        .navigation-button:active {
          transform: scale(0.9);
        }

        @media (prefers-reduced-motion: reduce) {
          .answer-row,
          .navigation-button {
            transition: none;
          }

          .navigation-button:active {
            transform: none;
          }
        }
      `}</style>
    </>
  );
}