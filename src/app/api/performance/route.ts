import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quizSessions, performanceLog, questions, userProfile } from "@/lib/schema";
import { desc, eq, isNotNull } from "drizzle-orm";
import { getLevelInfo } from "@/lib/xp";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get("videoId");

    const sessionsQuery = videoId
      ? db.select().from(quizSessions).where(eq(quizSessions.videoId, videoId)).orderBy(desc(quizSessions.id)).limit(20)
      : db.select().from(quizSessions).orderBy(desc(quizSessions.id)).limit(20);

    const sessions = await sessionsQuery;
    const perfQuery = videoId
      ? db.select().from(performanceLog).where(eq(performanceLog.videoId, videoId))
      : db.select().from(performanceLog);
    const performance = await perfQuery;

    const allQuestions = await db.select().from(questions).where(isNotNull(questions.userAnswer));
    const totalAnswered = allQuestions.length;
    const totalCorrect = allQuestions.filter((q) => q.isCorrect).length;
    const totalHintsUsed = allQuestions.filter((q) => q.hintUsed).length;
    const overallAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;

    const completedSessions = sessions.filter((s) => s.completedAt && s.score !== null);
    const avgScore = completedSessions.length > 0
      ? completedSessions.reduce((acc, s) => acc + (s.score ?? 0), 0) / completedSessions.length
      : 0;
    const bestScore = completedSessions.length > 0
      ? Math.max(...completedSessions.map((s) => s.score ?? 0))
      : 0;

    const scoreHistory = completedSessions.slice(0, 10).reverse().map((s, i) => ({
      quiz: i + 1,
      score: s.score ?? 0,
      total: s.totalQuestions,
      percentage: Math.round(((s.score ?? 0) / s.totalQuestions) * 100),
      difficulty: s.difficulty,
    }));

    const difficultyBreakdown = {
      easy: completedSessions.filter((s) => s.difficulty === "easy").length,
      medium: completedSessions.filter((s) => s.difficulty === "medium").length,
      hard: completedSessions.filter((s) => s.difficulty === "hard").length,
    };

    const weakTopics = performance
      .filter((p) => p.wrongCount >= 2)
      .sort((a, b) => b.wrongCount - a.wrongCount)
      .map((p) => ({
        topic: p.topic,
        wrongCount: p.wrongCount,
        totalAttempts: p.totalAttempts,
        accuracy: Math.round(((p.totalAttempts - p.wrongCount) / p.totalAttempts) * 100),
      }));

    const allTopics = performance
      .sort((a, b) => b.totalAttempts - a.totalAttempts)
      .map((p) => ({
        topic: p.topic,
        wrongCount: p.wrongCount,
        totalAttempts: p.totalAttempts,
        accuracy: Math.round(((p.totalAttempts - p.wrongCount) / p.totalAttempts) * 100),
      }));

    // XP & Streak
    const profiles = await db.select().from(userProfile);
    const profile = profiles[0] ?? { xp: 0, level: 1, streak: 0, longestStreak: 0, lastQuizDate: null };
    const levelInfo = getLevelInfo(profile.xp);

    return NextResponse.json({
      totalSessions: sessions.length,
      completedSessions: completedSessions.length,
      avgScore: Math.round(avgScore * 100) / 100,
      bestScore,
      overallAccuracy,
      totalHintsUsed,
      scoreHistory,
      difficultyBreakdown,
      weakTopics,
      allTopics,
      recentSessions: sessions.slice(0, 10).map((s) => ({
        id: s.id,
        videoId: s.videoId,
        score: s.score,
        total: s.totalQuestions,
        difficulty: s.difficulty,
        completedAt: s.completedAt,
        percentage: s.score !== null ? Math.round((s.score / s.totalQuestions) * 100) : null,
      })),
      // XP & Streak
      xp: profile.xp,
      level: profile.level,
      levelTitle: levelInfo.current.title,
      levelProgressPct: levelInfo.progressPct,
      xpIntoLevel: levelInfo.xpIntoLevel,
      xpForNextLevel: levelInfo.xpForNextLevel,
      nextLevelTitle: levelInfo.next?.title ?? null,
      streak: profile.streak,
      longestStreak: profile.longestStreak,
    });
  } catch (error: unknown) {
    console.error("Performance error:", error);
    return NextResponse.json({ error: "Failed to fetch performance" }, { status: 500 });
  }
}
