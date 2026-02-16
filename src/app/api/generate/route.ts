import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quizSessions, questions } from "@/lib/schema";
import { extractVideoId, getTranscript } from "@/lib/youtube";
import { generateQuestions } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    const { url, difficulty = "medium" } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "YouTube URL is required" }, { status: 400 });
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json({ error: "Invalid YouTube URL" }, { status: 400 });
    }

    // Extract transcript
    const { fullText } = await getTranscript(videoId);

    if (!fullText || fullText.trim().length < 50) {
      return NextResponse.json(
        { error: "Could not extract sufficient transcript from this video. The video may not have captions." },
        { status: 400 }
      );
    }

    // Generate questions via Gemini
    const generatedQuestions = await generateQuestions(fullText, difficulty);

    // Create quiz session
    const [session] = await db
      .insert(quizSessions)
      .values({
        videoId,
        difficulty,
        totalQuestions: generatedQuestions.length,
      })
      .returning();

    // Store questions
    const insertedQuestions = await db
      .insert(questions)
      .values(
        generatedQuestions.map((q) => ({
          sessionId: session.id,
          questionText: q.questionText,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          topic: q.topic,
          timestamp: q.timestamp,
        }))
      )
      .returning();

    return NextResponse.json({
      sessionId: session.id,
      videoId,
      difficulty,
      questions: insertedQuestions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        topic: q.topic,
        timestamp: q.timestamp,
      })),
    });
  } catch (error: unknown) {
    console.error("Generate error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate questions";
    if (message.includes("429") || message.includes("quota")) {
      return NextResponse.json(
        { error: "Gemini API rate limit reached. Please wait a minute and try again." },
        { status: 429 }
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
