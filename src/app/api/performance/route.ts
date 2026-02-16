import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quizSessions, performanceLog } from "@/lib/schema";
import { desc, eq } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get("videoId");

    // Recent sessions
    const sessionsQuery = videoId
      ? db.select().from(quizSessions).where(eq(quizSessions.videoId, videoId)).orderBy(desc(quizSessions.id)).limit(10)
      : db.select().from(quizSessions).orderBy(desc(quizSessions.id)).limit(10);

    const sessions = await sessionsQuery;

    // Performance / misconceptions
    const perfQuery = videoId
      ? db.select().from(performanceLog).where(eq(performanceLog.videoId, videoId))
      : db.select().from(performanceLog);

    const performance = await perfQuery;

    const totalSessions = sessions.length;
    const completedSessions = sessions.filter((s) => s.completedAt).length;
    const avgScore =
      completedSessions > 0
        ? sessions
            .filter((s) => s.score !== null)
            .reduce((acc, s) => acc + (s.score ?? 0), 0) / completedSessions
        : 0;

    const weakTopics = performance
      .filter((p) => p.wrongCount >= 2)
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .map((p) => ({ topic: p.topic, wrongCount: p.wrongCount, totalAttempts: p.totalAttempts }));

    return NextResponse.json({
      totalSessions,
      completedSessions,
      avgScore: Math.round(avgScore * 100) / 100,
      weakTopics,
      recentSessions: sessions.map((s) => ({
        id: s.id,
        videoId: s.videoId,
        score: s.score,
        total: s.totalQuestions,
        difficulty: s.difficulty,
        completedAt: s.completedAt,
      })),
    });
  } catch (error: unknown) {
    console.error("Performance error:", error);
    return NextResponse.json({ error: "Failed to fetch performance" }, { status: 500 });
  }
}
