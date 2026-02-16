import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { questions, quizSessions, performanceLog } from "@/lib/schema";
import { eq, and } from "drizzle-orm";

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

      // Update question with user's answer
      await db
        .update(questions)
        .set({ userAnswer: ans.userAnswer, isCorrect })
        .where(eq(questions.id, ans.questionId));

      // Track performance by topic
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

    // Determine next difficulty
    const percentage = (score / answers.length) * 100;
    let suggestedDifficulty: "easy" | "medium" | "hard" = "medium";
    if (percentage >= 80) suggestedDifficulty = "hard";
    else if (percentage < 40) suggestedDifficulty = "easy";

    // Detect misconceptions (topics wrong 2+ times)
    const [session] = await db
      .select()
      .from(quizSessions)
      .where(eq(quizSessions.id, sessionId));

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
    });
  } catch (error: unknown) {
    console.error("Submit error:", error);
    return NextResponse.json({ error: "Failed to submit answers" }, { status: 500 });
  }
}
