"use client";

import { useRouter } from "next/navigation";
import Road from "../../components/Road";
import { useContext, useEffect, useState } from "react";
import { FrameContext } from "../../components/PhoneFrame";
import { getTimeBoxColor } from "../../components/TimeBox";
import TimeButton from "../../components/TimeButton";
import { IoHomeOutline } from "react-icons/io5";
import { MdOutlineDirectionsBike } from "react-icons/md";

type Account = {
  language?: string;
  date?: string;
};

type LanguageItem = {
  memo?: string;
  language?: string;
  text6?: string;
  button5?: string;
};

export default function DatePage() {
  const frameOn = useContext(FrameContext);
  const hour = new Date().getHours();
  const router = useRouter();

  const iconBottom = frameOn ? 30 : 66;

  // 固定サイズ設定
  const RESULT_WIDTH = 300;
  const RESULT_HEIGHT = 180;

  const BUTTON_WIDTH = 200;
  const BUTTON_HEIGHT = 50;

  // 結果エリアの表示位置
  const CONTENT_TOP = 160;
  const CONTENT_GAP = 20;

  const [accuracyLabel, setAccuracyLabel] =
    useState("正答率");

  const [accuracyValue, setAccuracyValue] =
    useState("0%");

  const [retryLabel, setRetryLabel] =
    useState("RETRY");

  // 正答率と言語設定の読み込み
  useEffect(() => {
    const loadAccuracyLabel = async () => {
      try {
        let accountLanguage = "";
        let rawDate = "";

        // localStorageからユーザー情報を取得
        const storedUser = localStorage.getItem("user");

        if (storedUser) {
          try {
            const parsed = JSON.parse(
              storedUser
            ) as Account;

            accountLanguage = parsed?.language ?? "";
            rawDate = parsed?.date ?? "";

          } catch {
            accountLanguage = "";
            rawDate = "";
          }
        }

        // ユーザー情報のフォールバック
        if (!accountLanguage || !rawDate) {
          const accountRes = await fetch(
            "/myacount.json",
            {
              cache: "no-store",
            }
          );

          if (accountRes.ok) {
            const accountData = await accountRes.json();

            const account = Array.isArray(accountData)
              ? (accountData[0] as Account | undefined)
              : undefined;

            if (!accountLanguage) {
              accountLanguage = account?.language ?? "";
            }

            if (!rawDate) {
              rawDate = account?.date ?? "";
            }
          }
        }

        // 正答率の設定
        if (
          typeof rawDate === "string" &&
          rawDate.trim()
        ) {
          const normalized = rawDate
            .trim()
            .replace(/%$/, "");

          setAccuracyValue(`${normalized}%`);
        }

        // 言語情報の取得
        const languageRes = await fetch(
          "/language.json",
          {
            cache: "no-store",
          }
        );

        if (!languageRes.ok) return;

        const languageData = await languageRes.json();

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

        // 多言語対応
        if (matched?.text6) {
          setAccuracyLabel(matched.text6);
        }

        if (matched?.button5) {
          setRetryLabel(matched.button5);
        }

      } catch (e) {
        console.error(
          "結果情報の読み込みに失敗しました",
          e
        );
      }
    };

    loadAccuracyLabel();
  }, []);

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
          {/* 結果表示エリア */}
          <div
            style={{
              position: "absolute",
              top: CONTENT_TOP,
              left: "50%",
              transform: "translateX(-50%)",
              width: RESULT_WIDTH,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: CONTENT_GAP,
              boxSizing: "border-box",
            }}
          >
            {/* 正答率ボックス */}
            <div
              className="result-box"
              style={{
                width: RESULT_WIDTH,
                height: RESULT_HEIGHT,
                minWidth: RESULT_WIDTH,
                minHeight: RESULT_HEIGHT,
                maxWidth: RESULT_WIDTH,
                maxHeight: RESULT_HEIGHT,
                boxSizing: "border-box",
                background: getTimeBoxColor(hour),
                borderRadius: 10,
                padding: 16,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                textAlign: "center",
                overflow: "hidden",
              }}
            >
              {/* 正答率ラベル */}
              <div
                style={{
                  fontSize: 20,
                  fontWeight: "bold",
                  color: "#222",
                  lineHeight: 1.4,
                  overflowWrap: "anywhere",
                }}
              >
                {accuracyLabel}
              </div>

              {/* 正答率の数値 */}
              <div
                className="accuracy-value"
                style={{
                  fontSize: 56,
                  fontWeight: "bold",
                  color: "#222",
                  lineHeight: 1.2,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {accuracyValue}
              </div>
            </div>

            {/* RETRYボタン */}
            <div
              className="retry-button"
              style={{
                width: BUTTON_WIDTH,
                height: BUTTON_HEIGHT,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TimeButton
                label={retryLabel}
                hour={hour}
                style={{
                  width: BUTTON_WIDTH,
                  height: BUTTON_HEIGHT,
                  minWidth: BUTTON_WIDTH,
                  minHeight: BUTTON_HEIGHT,
                  boxSizing: "border-box",
                  margin: 0,
                  padding: "0 12px",
                  fontSize: 18,
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
                onClick={() => router.push("/quiz")}
              />
            </div>

            {/* 解説ボタン */}
            <div
              className="retry-button"
              style={{
                width: BUTTON_WIDTH,
                height: BUTTON_HEIGHT,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TimeButton
                label="解説を見る"
                hour={hour}
                style={{
                  width: BUTTON_WIDTH,
                  height: BUTTON_HEIGHT,
                  minWidth: BUTTON_WIDTH,
                  minHeight: BUTTON_HEIGHT,
                  boxSizing: "border-box",
                  margin: 0,
                  padding: "0 12px",
                  fontSize: 18,
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
                onClick={() => router.push("/setumei")}
              />
            </div>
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

      {/* アニメーション設定 */}
      <style jsx>{`
        /* 結果ボックスの登場モーション */
        .result-box {
          animation: resultAppear 0.4s ease-out;
        }

        @keyframes resultAppear {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* 正答率の表示モーション */
        .accuracy-value {
          animation: accuracyAppear 0.5s ease-out;
        }

        @keyframes accuracyAppear {
          from {
            opacity: 0;
            transform: scale(0.85);
          }

          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        /* RETRYボタンのモーション */
        .retry-button {
          transition:
            transform 0.15s ease,
            filter 0.15s ease;

          touch-action: manipulation;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }

        .retry-button:active {
          transform: scale(0.93);
          filter: brightness(0.85);
        }

        @media (hover: hover) {
          .retry-button:hover {
            filter: brightness(1.08);
          }
        }

        /* ナビゲーションボタン */
        .navigation-button {
          transition: transform 0.15s ease;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }

        .navigation-button:active {
          transform: scale(0.9);
        }

        /* アニメーション軽減設定 */
        @media (prefers-reduced-motion: reduce) {
          .result-box,
          .accuracy-value {
            animation: none;
          }

          .retry-button,
          .navigation-button {
            transition: none;
          }

          .retry-button:active,
          .navigation-button:active {
            transform: none;
          }
        }
      `}</style>
    </>
  );
}