"use client";

import { useRouter } from "next/navigation";
import Road from "../../components/Road";
import { useContext, useEffect, useState } from "react";
import { FrameContext } from "../../components/PhoneFrame";
import { IoHomeOutline } from "react-icons/io5";
import { MdOutlineDirectionsBike } from "react-icons/md";
import TimeBox, { getTimeBoxColor } from "../../components/TimeBox";
import TimeButton from "../../components/TimeButton";
import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";

type Account = {
  name: string;
  email: string;
  language: string;
};

type LanguageItem = {
  language?: string;
};

export default function MyPage() {
  const frameOn = useContext(FrameContext);
  const router = useRouter();

  const iconBottom = frameOn ? 30 : 66;
  const hour = new Date().getHours();

  // 入力項目のサイズ
  const fieldWidth = 285;
  const fieldHeight = 45;

  const [account, setAccount] = useState<Account | null>(null);
  const [languages, setLanguages] = useState<string[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [status, setStatus] = useState("読み込み中...");
  const [saveStatus, setSaveStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // ユーザー情報と言語一覧の読み込み
  useEffect(() => {
    const savedUser = localStorage.getItem("user");

    if (savedUser) {
      const user = JSON.parse(savedUser);

      setAccount({
        name: user.name,
        email: user.email,
        language: user.language,
      });

      setSelectedLanguage(user.language);
      setStatus("");
    } else {
      setStatus("ログインしてください");
    }

    // 言語一覧の読み込み
    const loadLanguages = async () => {
      try {
        const res = await fetch("/language.json", {
          cache: "no-store",
        });

        if (!res.ok) return;

        const data: LanguageItem[] = await res.json();

        const languageOptions: string[] = Array.from(
          new Set(
            data
              .map((item: LanguageItem) => item.language)
              .filter(
                (value): value is string =>
                  typeof value === "string" &&
                  value.length > 0
              )
          )
        );

        setLanguages(languageOptions);
      } catch (e) {
        console.error(e);
      }
    };

    loadLanguages();
  }, []);

  // 保存成功メッセージを2秒後に消す
  useEffect(() => {
    if (saveStatus !== "✓ 保存しました") return;

    const timer = setTimeout(() => {
      setSaveStatus("");
    }, 2000);

    return () => clearTimeout(timer);
  }, [saveStatus]);

  // 選択した言語の保存
  const handleSaveLanguage = async () => {
    // 保存中の連打を防止
    if (isSaving) return;

    if (!selectedLanguage) {
      setSaveStatus("言語を選択してください");
      return;
    }

    const uid = auth.currentUser?.uid;

    if (!uid) {
      setSaveStatus("ログインが必要です");
      return;
    }

    setIsSaving(true);
    setSaveStatus("");

    try {
      // Firestoreの更新
      await updateDoc(doc(db, "user", uid), {
        language: selectedLanguage,
      });

      // localStorageの更新
      const stored = localStorage.getItem("user");

      if (stored) {
        const user = JSON.parse(stored);

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...user,
            language: selectedLanguage,
          })
        );
      }

      // 画面上のユーザー情報を更新
      setAccount((prev) =>
        prev
          ? {
              ...prev,
              language: selectedLanguage,
            }
          : prev
      );

      // 保存成功
      setSaveStatus("✓ 保存しました");

    } catch (e) {
      console.error(e);
      setSaveStatus("保存に失敗しました");

    } finally {
      setIsSaving(false);
    }
  };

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
            padding: 20,
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <h1
            style={{
              marginBottom: 20,
            }}
          >
            マイページ
          </h1>

          {/* ユーザー情報エリア */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
              width: "100%",
            }}
          >
            {/* 名前 */}
            <div
              style={{
                width: fieldWidth,
                maxWidth: "100%",
              }}
            >
              <TimeBox
                hour={hour}
                width={fieldWidth}
                height={fieldHeight}
              >
                {account?.name || status}
              </TimeBox>
            </div>

            {/* メールアドレス */}
            <div
              style={{
                width: fieldWidth,
                maxWidth: "100%",
              }}
            >
              <TimeBox
                hour={hour}
                width={fieldWidth}
                height={fieldHeight}
              >
                {account?.email || status}
              </TimeBox>
            </div>

            {/* 言語選択 */}
            <select
              value={selectedLanguage}
              onChange={(e) =>
                setSelectedLanguage(e.target.value)
              }
              disabled={isSaving}
              aria-label="Language"
              style={{
                width: fieldWidth,
                maxWidth: "100%",
                height: fieldHeight,
                boxSizing: "border-box",
                border: "none",
                outline: "none",
                appearance: "none",
                WebkitAppearance: "none",
                MozAppearance: "none",
                boxShadow: "none",
                borderRadius: 6,
                background: getTimeBoxColor(hour),
                padding: "0 10px",
                color: "#222",
                fontSize: 14,
                margin: 0,
                cursor: "pointer",
              }}
            >
              <option value="" disabled>
                Language
              </option>

              {languages.map((language) => (
                <option key={language} value={language}>
                  {language}
                </option>
              ))}
            </select>

            {/* 保存ボタン */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                width: "100%",
                marginTop: 5,
              }}
            >
              <div
                className={`save-button-animation ${
                  isSaving ? "saving" : ""
                }`}
                aria-busy={isSaving}
              >
                <TimeButton
                  label={isSaving ? "保存中..." : "保存"}
                  hour={hour}
                  style={{
                    width: 200,
                    height: 50,
                    boxSizing: "border-box",
                    margin: 0,
                    cursor: isSaving
                      ? "wait"
                      : "pointer",
                  }}
                  onClick={handleSaveLanguage}
                />
              </div>
            </div>

            {/* 保存結果 */}
            <div
              role="status"
              aria-live="polite"
              style={{
                minHeight: 24,
                width: "100%",
                textAlign: "center",
              }}
            >
              {saveStatus && (
                <p
                  className="save-status"
                  style={{
                    margin: 0,
                    fontSize: 14,
                    fontWeight: "bold",
                    color:
                      saveStatus === "✓ 保存しました"
                        ? "#ffffff"
                        : "#b91c1c",
                  }}
                >
                  {saveStatus}
                </p>
              )}
            </div>
          </div>

          {/* ホーム画面への移動 */}
          <button
            type="button"
            onClick={() => router.push("/home")}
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

          {/* マイページへの移動 */}
          <button
            type="button"
            onClick={() => router.push("/mypage")}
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

        {frameOn && <Road insideFrame={true} />}
      </div>

      {!frameOn && <Road insideFrame={false} />}

      {/* アニメーション設定 */}
      <style jsx>{`
        .save-button-animation {
          display: inline-flex;
          transform: scale(1);
          transition:
            transform 0.15s ease,
            filter 0.15s ease,
            opacity 0.15s ease;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
          user-select: none;
        }

        /* マウスを重ねた時 */
        @media (hover: hover) {
          .save-button-animation:hover {
            filter: brightness(1.08);
          }
        }

        /* ボタンを押した瞬間 */
        .save-button-animation:active {
          transform: scale(0.93);
          filter: brightness(0.9);
        }

        /* 保存処理中 */
        .save-button-animation.saving {
          opacity: 0.65;
          pointer-events: none;
        }

        /* 保存結果の表示モーション */
        .save-status {
          animation: fadeIn 0.25s ease-out;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(5px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* アニメーション軽減設定への対応 */
        @media (prefers-reduced-motion: reduce) {
          .save-button-animation {
            transition: none;
          }

          .save-button-animation:active {
            transform: none;
          }

          .save-status {
            animation: none;
          }
        }
      `}</style>
    </>
  );
}