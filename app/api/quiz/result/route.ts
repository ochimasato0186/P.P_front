import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// JSONファイルの保存先
const dataDir = path.join(process.cwd(), "data");

const filePath = path.join(
  dataDir,
  "quizresult.json"
);

const historyPath = path.join(
  dataDir,
  "quizhistory.json"
);

// 履歴データの型
type QuizHistory = {
  uid: string | null;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  answeredAt: string;
};

// 最新のクイズ結果を取得
export async function GET() {
  try {
    const fileData = await fs.readFile(
      filePath,
      "utf-8"
    );

    const data = JSON.parse(fileData);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });

  } catch (error) {
    console.error("JSON読み込みエラー:", error);

    return NextResponse.json(
      {
        message: "クイズ結果の取得に失敗しました",
      },
      { status: 500 }
    );
  }
}

// クイズ結果と履歴を保存
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // データ形式の確認
    if (
      !body ||
      !Array.isArray(body.results) ||
      body.results.length === 0 ||
      !Number.isFinite(body.accuracy) ||
      body.accuracy < 0 ||
      body.accuracy > 100 ||
      !Number.isInteger(body.totalQuestions) ||
      body.totalQuestions !== body.results.length ||
      !Number.isInteger(body.correctCount) ||
      body.correctCount < 0 ||
      body.correctCount > body.totalQuestions
    ) {
      return NextResponse.json(
        {
          message: "データ形式が正しくありません",
        },
        { status: 400 }
      );
    }

    // dataフォルダの確認
    await fs.mkdir(dataDir, {
      recursive: true,
    });

    // サーバー側で回答日時を設定
    const answeredAt = new Date().toISOString();

    const resultData = {
      ...body,
      answeredAt,
    };

    // 既存の履歴を読み込む
    let history: QuizHistory[] = [];

    try {
      const historyData = await fs.readFile(
        historyPath,
        "utf-8"
      );

      const parsed = JSON.parse(
        historyData.replace(/^\uFEFF/, "")
      );

      if (!Array.isArray(parsed)) {
        throw new Error("履歴データの形式が不正です");
      }

      history = parsed;

    } catch (error) {
      // ファイルが存在しない場合のみ空配列にする
      if (
        (error as NodeJS.ErrnoException).code !== "ENOENT"
      ) {
        throw error;
      }
    }

    // 新しい履歴データ
    const newHistory: QuizHistory = {
      uid: body.uid ?? null,
      totalQuestions: body.totalQuestions,
      correctCount: body.correctCount,
      accuracy: body.accuracy,
      answeredAt,
    };

    // 履歴に追加
    history.push(newHistory);

    // 最新のクイズ結果を保存
    await fs.writeFile(
      filePath,
      JSON.stringify(resultData, null, 2),
      "utf-8"
    );

    // クイズ履歴を保存
    await fs.writeFile(
      historyPath,
      JSON.stringify(history, null, 2),
      "utf-8"
    );

    console.log("クイズ結果保存成功:", filePath);
    console.log("クイズ履歴保存成功:", historyPath);

    return NextResponse.json(
      {
        success: true,
        message: "クイズ結果と履歴を保存しました",
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("JSON保存エラー:", error);

    return NextResponse.json(
      {
        success: false,
        message: "クイズ結果の保存に失敗しました",
      },
      { status: 500 }
    );
  }
}