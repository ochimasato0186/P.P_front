import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const historyPath = path.join(
  process.cwd(),
  "data",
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

export async function GET(request: Request) {
  try {
    // ユーザーIDの取得
    const { searchParams } = new URL(request.url);
    const uid = searchParams.get("uid");

    if (!uid) {
      return NextResponse.json(
        {
          message: "ユーザーIDが指定されていません",
        },
        { status: 400 }
      );
    }

    // JSONの読み込み
    const fileData = await fs.readFile(
      historyPath,
      "utf-8"
    );

    const history: QuizHistory[] = JSON.parse(
      fileData.replace(/^\uFEFF/, "")
    );

    if (!Array.isArray(history)) {
      throw new Error("履歴データの形式が不正です");
    }

    // 現在日時
    const now = Date.now();

    // 7日前の日時
    const sevenDaysAgo =
      now - 7 * 24 * 60 * 60 * 1000;

    // 対象ユーザーの直近7日間の履歴
    const weeklyHistory = history.filter((item) => {
      const answeredAt = new Date(
        item.answeredAt
      ).getTime();

      return (
        item.uid === uid &&
        Number.isFinite(item.accuracy) &&
        item.accuracy >= 0 &&
        item.accuracy <= 100 &&
        answeredAt >= sevenDaysAgo &&
        answeredAt <= now
      );
    });

    // 履歴が存在しない場合
    if (weeklyHistory.length === 0) {
      return NextResponse.json(
        {
          highestAccuracy: null,
          answeredAt: null,
          attemptCount: 0,
          periodDays: 7,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // 正答率の高い順に並び替え
    // 同じ正答率の場合は最新の記録を優先
    weeklyHistory.sort((a, b) => {
      return (
        b.accuracy - a.accuracy ||
        new Date(b.answeredAt).getTime() -
          new Date(a.answeredAt).getTime()
      );
    });

    // 最高正答率
    const bestResult = weeklyHistory[0];

    return NextResponse.json(
      {
        highestAccuracy: bestResult.accuracy,
        answeredAt: bestResult.answeredAt,
        attemptCount: weeklyHistory.length,
        periodDays: 7,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

  } catch (error) {
    console.error("履歴取得エラー:", error);

    return NextResponse.json(
      {
        message: "クイズ履歴の取得に失敗しました",
      },
      { status: 500 }
    );
  }
}