import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { questions, quizSessions, performanceLog, userProfile } from "@/lib/schema";
import { eq, and } from "drizzle-orm";
import { calculateXP, getLevelInfo } from "@/lib/xp";

interface AnswerPayload {
  questionId: number;
  userAnswer: string;
}

export async function POST(req: NextRequest) {
  try {
    const { sessionId, answers } = (await req.json()) as {
      sessionId: number;
      answers: AnswerPayload[];
    };

    if (!sessionId || !answers?.length) {
      return NextResponse.json({ error: "sessionId and answers required" }, { status: 400 });
    }

    let score = 0;
    let hintsUsed = 0;
    const results: Array<{
      questionId: number;
      userAnswer: string;
      correctAnswer: string;
      isCorrect: boolean;
      explanation: string;
      topic: string | null;
      timestamp: number | null;
    }> = [];

    for (const ans of answers) {
      const [question] = await db
        .select()
        .from(questions)
        .where(eq(questions.id, ans.questionId));

      if (!question) continue;

      const isCorrect = ans.userAnswer === question.correctAnswer;
      if (isCorrect) score++;
      if (question.hintUsed) hintsUsed++;

      await db
        .update(questions)
        .set({ userAnswer: ans.userAnswer, isCorrect })
        .where(eq(questions.id, ans.questionId));

      if (question.topic) {
        const [session] = await db
          .select()
          .from(quizSessions)
          .where(eq(quizSessions.id, sessionId));

        const [existing] = await db
          .select()
          .from(performanceLog)
          .where(
            and(
              eq(performanceLog.videoId, session.videoId),
              eq(performanceLog.topic, question.topic)
            )
          );

        if (existing) {
          await db
            .update(performanceLog)
            .set({
              wrongCount: isCorrect ? existing.wrongCount : existing.wrongCount + 1,
              totalAttempts: existing.totalAttempts + 1,
            })
            .where(eq(performanceLog.id, existing.id));
        } else {
          await db.insert(performanceLog).values({
            videoId: session.videoId,
            topic: question.topic,
            wrongCount: isCorrect ? 0 : 1,
            totalAttempts: 1,
          });
        }
      }

      results.push({
        questionId: question.id,
        userAnswer: ans.userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation,
        topic: question.topic,
        timestamp: question.timestamp,
      });
    }

    // Update session
    await db
      .update(quizSessions)
      .set({ score, completedAt: new Date().toISOString() })
      .where(eq(quizSessions.id, sessionId));

    // ── Streak & XP ──────────────────────────────────────────────────────────
    const [session] = await db
      .select()
      .from(quizSessions)
      .where(eq(quizSessions.id, sessionId));

    const todayDate = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    // Get or create profile
    const profiles = await db.select().from(userProfile);
    let profile = profiles[0];
    if (!profile) {
      await db.insert(userProfile).values({});
      const [p] = await db.select().from(userProfile);
      profile = p;
    }

    // Calculate streak
    let newStreak = profile.streak;
    let streakBroken = false;
    const last = profile.lastQuizDate;

    if (!last) {
      newStreak = 1;
    } else {
      const lastDate = new Date(last);
      const today = new Date(todayDate);
      const diffDays = Math.round((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        // Same day — streak unchanged
      } else if (diffDays === 1) {
        newStreak = profile.streak + 1;
      } else {
        newStreak = 1;
        streakBroken = profile.streak >= 2;
      }
    }

    const longestStreak = Math.max(profile.longestStreak, newStreak);

    // Calculate XP earned
    const xpResult = calculateXP(score, answers.length, session.difficulty, newStreak, hintsUsed);
    const newXP = profile.xp + xpResult.total;
    const oldLevelInfo = getLevelInfo(profile.xp);
    const newLevelInfo = getLevelInfo(newXP);
    const leveledUp = newLevelInfo.current.level > oldLevelInfo.current.level;

    // Save updated profile
    await db
      .update(userProfile)
      .set({
        xp: newXP,
        level: newLevelInfo.current.level,
        streak: newStreak,
        lastQuizDate: todayDate,
        longestStreak,
      })
      .where(eq(userProfile.id, profile.id));

    // Determine next difficulty
    const percentage = Math.round((score / answers.length) * 100);
    let suggestedDifficulty: "easy" | "medium" | "hard" = "medium";
    if (percentage >= 80) suggestedDifficulty = "hard";
    else if (percentage < 40) suggestedDifficulty = "easy";

    // Misconceptions
    const misconceptions = await db
      .select()
      .from(performanceLog)
      .where(eq(performanceLog.videoId, session.videoId));

    const weakTopics = misconceptions
      .filter((m) => m.wrongCount >= 2)
      .map((m) => m.topic);

    return NextResponse.json({
      sessionId,
      score,
      total: answers.length,
      percentage,
      suggestedDifficulty,
      weakTopics,
      results,
      // XP & streak
      xpEarned: xpResult.total,
      xpBreakdown: xpResult.breakdown,
      newXP,
      newLevel: newLevelInfo.current.level,
      newLevelTitle: newLevelInfo.current.title,
      leveledUp,
      streak: newStreak,
      streakBroken,
      longestStreak,
    });
  } catch (error: unknown) {
    console.error("Submit error:", error);
    return NextResponse.json({ error: "Failed to submit answers" }, { status: 500 });
  }
}
