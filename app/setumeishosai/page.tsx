"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useContext, useEffect, useState } from "react";
import Road from "../../components/Road";
import { FrameContext } from "../../components/PhoneFrame";
import { getTimeBoxColor } from "../../components/TimeBox";
import TimeButton from "../../components/TimeButton";
import { IoHomeOutline } from "react-icons/io5";
import { MdOutlineDirectionsBike } from "react-icons/md";

type QuizResult = {
  questionNo: number;
  type: "trueFalse" | "multipleChoice";
  question: string;
  userAnswer: string | number | null;
  correctAnswer: string | number;
  isCorrect: boolean;
  options: string[];
  explanation: string;
  reference: string;
};

export default function SetumeiShosaiPage() {
  return (
    <Suspense fallback={<div role="status">読み込み中...</div>}>
      <DetailContent />
    </Suspense>
  );
}

function DetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const no = searchParams.get("no");
  const frameOn = useContext(FrameContext);
  const hour = new Date().getHours();
  const iconBottom = frameOn ? 30 : 66;
  const color = getTimeBoxColor(hour);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setResult(null);
    setError("");
    async function loadResult() {
      try {
        if (!no || !/^\d+$/.test(no) || Number(no) < 1) {
          throw new Error("問題番号が正しくありません");
        }
        const response = await fetch("/api/quiz/result", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("解答データの取得に失敗しました");
        const data = await response.json();
        if (!Array.isArray(data.results)) throw new Error("解答データの形式が正しくありません");
        const found = data.results.find((item: QuizResult) => item.questionNo === Number(no));
        if (!found) throw new Error("指定された問題が見つかりません");
        if (!controller.signal.aborted) setResult(found);
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "エラーが発生しました");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadResult();
    return () => controller.abort();
  }, [no]);

  return (
    <>
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        <main style={{ position: "relative", width: "100%", height: "100%", padding: 0, margin: 0, boxSizing: "border-box" }}>
          <h1 className="heading">{result ? `問題${result.questionNo}の解説` : "解説詳細"}</h1>
          <div className="content" style={{ bottom: iconBottom + 65 }}>
            {loading ? <p role="status">解説を読み込み中...</p> : error ? <p role="alert">{error}</p> : result && (
              <>
                <section className="panel" style={{ background: color }}>
                  <h2>問題文</h2>
                  <div>{result.question}</div>
                  {result.type === "multipleChoice" && Array.isArray(result.options) && (
                    <ol className="options">
                      {result.options.map((option, index) => <li key={index}>{option}</li>)}
                    </ol>
                  )}
                </section>
                <div className="answers">
                  <section className="panel answer" style={{ background: color }}>
                    <h2>自分の回答</h2>
                    <strong style={{ color: result.userAnswer == null ? "#334155" : result.isCorrect ? "#166534" : "#b91c1c" }}>{result.userAnswer ?? "未回答"}</strong>
                    <small>{result.userAnswer == null ? "未回答" : result.isCorrect ? "正解" : "不正解"}</small>
                  </section>
                  <section className="panel answer" style={{ background: color }}>
                    <h2>模範解答</h2>
                    <strong style={{ color: "#166534" }}>{result.correctAnswer}</strong>
                  </section>
                </div>
                <section className="panel" style={{ background: color }}>
                  <h2>解説</h2>
                  <div>{result.explanation || "解説データがありません"}</div>
                </section>
                <section className="panel" style={{ background: color }}>
                  <h2>参考資料</h2>
                  <div>{result.reference || "参考資料がありません"}</div>
                </section>
              </>
            )}
            <div className="back-button">
              <TimeButton label="解答一覧に戻る" hour={hour} style={{ width: 200, height: 50, boxSizing: "border-box", margin: 0, fontSize: 16, fontWeight: "bold", cursor: "pointer" }} onClick={() => router.push("/setumei")} />
            </div>
          </div>
          <button type="button" className="navigation-button" aria-label="マイページ" style={{ bottom: iconBottom, left: 16 }} onClick={() => router.push("/mypage")}><MdOutlineDirectionsBike size={50} /></button>
          <button type="button" className="navigation-button" aria-label="ホーム" style={{ bottom: iconBottom, right: 16 }} onClick={() => router.push("/home")}><IoHomeOutline size={50} /></button>
        </main>
        {frameOn && <Road insideFrame={true} />}
      </div>
      {!frameOn && <Road insideFrame={false} />}
      <style jsx>{`
        .heading { position: absolute; top: 30px; left: 50%; transform: translateX(-50%); width: 300px; max-width: calc(100% - 24px); margin: 0; font-size: 28px; font-weight: bold; color: #111; }
        .content { position: absolute; top: 96px; left: 50%; transform: translateX(-50%); width: 300px; max-width: calc(100% - 24px); box-sizing: border-box; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding-bottom: 8px; color: #222; }
        .panel { box-sizing: border-box; border-radius: 10px; padding: 12px; font-size: 14px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; flex-shrink: 0; }
        h2 { font-size: 16px; font-weight: bold; margin: 0 0 8px; }
        .options { margin: 12px 0 0; padding-left: 24px; }
        .options li { margin-bottom: 6px; }
        .answers { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; flex-shrink: 0; }
        .answer { text-align: center; }
        .answer strong { display: block; font-size: 28px; }
        .answer small { display: block; font-size: 12px; }
        .back-button { align-self: center; flex-shrink: 0; margin: 4px 0; transition: transform .15s ease, filter .15s ease; touch-action: manipulation; }
        .back-button:active { transform: scale(.93); filter: brightness(.85); }
        .navigation-button { position: absolute; width: 50px; height: 50px; background: transparent; border: none; padding: 0; margin: 0; cursor: pointer; z-index: 101; transition: transform .15s ease; touch-action: manipulation; }
        .navigation-button:active { transform: scale(.9); }
        @media (prefers-reduced-motion: reduce) { .back-button, .navigation-button { transition: none; } .back-button:active, .navigation-button:active { transform: none; } }
      `}</style>
    </>
  );
}
