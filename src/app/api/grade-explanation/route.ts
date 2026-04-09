import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { questions } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { gradeExplanation } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { questionId, studentExplanation } = await req.json();

    if (!questionId || !studentExplanation?.trim()) {
      return NextResponse.json({ error: "questionId and studentExplanation required" }, { status: 400 });
    }

    const [question] = await db
      .select()
      .from(questions)
      .where(eq(questions.id, questionId));

    if (!question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const options = [question.optionA, question.optionB, question.optionC, question.optionD];
    const correctOptionText = options[["A", "B", "C", "D"].indexOf(question.correctAnswer)];

    const result = await gradeExplanation(
      question.questionText,
      question.correctAnswer,
      correctOptionText,
      question.explanation,
      studentExplanation
    );

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error("Grade explanation error:", error);
    return NextResponse.json({ error: "Failed to grade explanation" }, { status: 500 });
  }
}
