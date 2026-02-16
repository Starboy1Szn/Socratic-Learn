import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { questions } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { generateHint } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { questionId, userAnswer } = await req.json();

    if (!questionId || !userAnswer) {
      return NextResponse.json({ error: "questionId and userAnswer required" }, { status: 400 });
    }

    const [question] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, questionId));

    if (!question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    if (userAnswer === question.correctAnswer) {
      return NextResponse.json({ hint: "That's actually correct! Well done." });
    }

    const hint = await generateHint(
      question.questionText,
      [question.optionA, question.optionB, question.optionC, question.optionD],
      question.correctAnswer,
      userAnswer
    );

    // Mark hint as used
    await db
      .update(questions)
      .set({ hintUsed: true })
      .where(eq(questions.id, questionId));

    return NextResponse.json({ hint });
  } catch (error: unknown) {
    console.error("Hint error:", error);
    return NextResponse.json({ error: "Failed to generate hint" }, { status: 500 });
  }
}
