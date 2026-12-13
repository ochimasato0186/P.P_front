"use client";

import { useRouter } from "next/navigation";
import TimeButton from "../../components/TimeButton";
import Road from "../../components/Road";
import { useContext, useEffect, useState } from "react";
import { FrameContext } from "../../components/PhoneFrame";
import { IoHomeOutline } from "react-icons/io5";
import { MdOutlineDirectionsBike } from "react-icons/md";
import TimeBox from "../../components/TimeBox";
import { auth } from "../../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";

type Account = {
  language?: string;
};

type LanguageItem = {
  memo?: string;
  language?: string;
  text3?: string;
  text4?: string;
  button4?: string;
};

// 最高正答率APIのデータ型
type QuizHistoryResponse = {
  highestAccuracy: number | null;
  answeredAt: string | null;
  attemptCount: number;
  periodDays: number;
};

export default function HomePage() {
  const hour = new Date().getHours();
  const router = useRouter();

  const frameOn = useContext(FrameContext);
  const iconBottom = frameOn ? 30 : 66;

  // 多言語対応
  const [quizTitle, setQuizTitle] =
    useState("自転車クイズ");

  const [startLabel, setStartLabel] =
    useState("START");

  const [bestScoreLabel, setBestScoreLabel] =
    useState("最高正答率");

  // 最高正答率
  const [bestScore, setBestScore] =
    useState<number | null>(null);

  const [scoreLoading, setScoreLoading] =
    useState(true);

  const [scoreError, setScoreError] =
    useState("");

  // 多言語情報の取得
  useEffect(() => {
    const loadTitle = async () => {
      try {
        const languageRes = await fetch(
          "/language.json",
          {
            cache: "no-store",
          }
        );

        if (!languageRes.ok) return;

        const languageData =
          await languageRes.json();

        let accountLanguage = "";

        const storedUser =
          localStorage.getItem("user");

        if (storedUser) {
          try {
            const parsed = JSON.parse(
              storedUser
            ) as Account;

            accountLanguage =
              parsed?.language ?? "";

          } catch {
            accountLanguage = "";
          }
        }

        // ユーザー情報のフォールバック
        if (!accountLanguage) {
          const accountRes = await fetch(
            "/myacount.json",
            {
              cache: "no-store",
            }
          );

          if (accountRes.ok) {
            const accountData =
              await accountRes.json();

            accountLanguage =
              (
                Array.isArray(accountData)
                  ? (accountData[0] as Account | undefined)
                  : undefined
              )?.language ?? "";
          }
        }

        if (
          !accountLanguage ||
          !Array.isArray(languageData)
        ) {
          return;
        }

        const matched = (
          languageData as LanguageItem[]
        ).find(
          (item) =>
            item.memo === accountLanguage ||
            item.language === accountLanguage
        );

        if (matched?.text3) {
          setQuizTitle(matched.text3);
        }

        if (matched?.text4) {
          setBestScoreLabel(matched.text4);
        }

        if (matched?.button4) {
          setStartLabel(matched.button4);
        }

      } catch (error) {
        console.error(
          "言語情報取得エラー:",
          error
        );
      }
    };

    loadTitle();
  }, []);

  // 直近7日間の最高正答率を取得
  useEffect(() => {
    let controller: AbortController | null = null;

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        controller?.abort();

        const currentController =
          new AbortController();

        controller = currentController;

        setScoreLoading(true);
        setScoreError("");
        setBestScore(null);

        // ログインしていない場合
        if (!user) {
          setScoreError("ログインしてください");
          setScoreLoading(false);
          return;
        }

        try {
          const response = await fetch(
            `/api/quiz/history?uid=${encodeURIComponent(
              user.uid
            )}`,
            {
              cache: "no-store",
              signal: currentController.signal,
            }
          );

          if (!response.ok) {
            throw new Error(
              `最高正答率取得エラー: ${response.status}`
            );
          }

          const data =
            (await response.json()) as QuizHistoryResponse;

          if (currentController.signal.aborted) {
            return;
          }

          setBestScore(data.highestAccuracy);

        } catch (error) {
          if (currentController.signal.aborted) {
            return;
          }

          console.error(
            "最高正答率の取得に失敗しました",
            error
          );

          setScoreError("取得失敗");

        } finally {
          if (!currentController.signal.aborted) {
            setScoreLoading(false);
          }
        }
      }
    );

    return () => {
      unsubscribe();
      controller?.abort();
    };
  }, []);

  return (
    <>
      <div
        style={
          frameOn
            ? {
                position: "relative",
                width: "100%",
                height: "100%",
              }
            : {
                position: "relative",
                width: "100vw",
                minHeight: "100vh",
              }
        }
      >
        <main
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
          }}
        >
          {/* クイズタイトル */}
          <h1
            style={{
              marginBottom: 8,
            }}
          >
            {quizTitle}
          </h1>

          {/* タイトル下のライン */}
          <div
            style={{
              width: 200,
              height: 4,
              background: "#222",
              borderRadius: 2,
              marginBottom: 16,
            }}
          />

          {/* STARTボタン */}
          <div className="start-button">
            <TimeButton
              label={startLabel}
              hour={hour}
              style={{
                width: 200,
                height: 50,
                boxSizing: "border-box",
                margin: 0,
                cursor: "pointer",
              }}
              onClick={() =>
                router.push("/quiz")
              }
            />
          </div>

          <div style={{ height: 24 }} />

          {/* 最高正答率ボックス */}
          <TimeBox
            hour={hour}
            width={260}
            height={130}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                textAlign: "center",
                color: "#222",
              }}
            >
              {/* 最高正答率ラベル */}
              <div
                style={{
                  fontSize: 16,
                  fontWeight: "bold",
                }}
              >
                {bestScoreLabel}
              </div>

              {/* 最高正答率の数値 */}
              <div
                className="best-score"
                aria-live="polite"
                style={{
                  fontSize:
                    scoreLoading ||
                    scoreError ||
                    bestScore === null
                      ? 18
                      : 40,

                  fontWeight: "bold",
                  lineHeight: 1.2,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {scoreLoading
                  ? "読み込み中..."
                  : scoreError
                    ? scoreError
                    : bestScore === null
                      ? "未挑戦"
                      : `${bestScore}%`}
              </div>

              {/* 集計期間 */}
              <div
                style={{
                  fontSize: 12,
                  color: "#444",
                }}
              >
                直近7日間
              </div>
            </div>
          </TimeBox>

          {/* ホームボタン */}
          <button
            type="button"
            className="navigation-button"
            onClick={() =>
              router.push("/home")
            }
            aria-label="ホーム画面へ移動"
            style={{
              position: "absolute",
              right: 16,
              bottom: iconBottom,
              background: "transparent",
              border: "none",
              padding: 0,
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
            onClick={() =>
              router.push("/mypage")
            }
            aria-label="マイページへ移動"
            style={{
              position: "absolute",
              left: 16,
              bottom: iconBottom,
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
              zIndex: 101,
            }}
          >
            <MdOutlineDirectionsBike size={50} />
          </button>
        </main>

        {frameOn && (
          <Road insideFrame={true} />
        )}
      </div>

      {!frameOn && (
        <Road insideFrame={false} />
      )}

      {/* アニメーション */}
      <style jsx>{`
        .start-button {
          transition:
            transform 0.15s ease,
            filter 0.15s ease;

          touch-action: manipulation;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .start-button:active {
          transform: scale(0.93);
          filter: brightness(0.85);
        }

        @media (hover: hover) {
          .start-button:hover {
            filter: brightness(1.08);
          }
        }

        .best-score {
          animation: scoreAppear 0.4s ease-out;
        }

        @keyframes scoreAppear {
          from {
            opacity: 0;
            transform: scale(0.9);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .navigation-button {
          transition: transform 0.15s ease;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        .navigation-button:active {
          transform: scale(0.9);
        }

        @media (prefers-reduced-motion: reduce) {
          .start-button,
          .navigation-button {
            transition: none;
          }

          .best-score {
            animation: none;
          }

          .start-button:active,
          .navigation-button:active {
            transform: none;
          }
        }
      `}</style>
    </>
  );
}