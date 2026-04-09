import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export interface GeneratedQuestion {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctAnswer: "A" | "B" | "C" | "D";
  explanation: string;
  topic: string;
  timestamp: number | null;
}

export async function generateQuestions(
  transcript: string,
  difficulty: "easy" | "medium" | "hard" = "medium"
): Promise<GeneratedQuestion[]> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

  const difficultyGuide = {
    easy: "basic recall and simple understanding",
    medium: "conceptual understanding and application",
    hard: "analysis, evaluation, and complex application",
  };

  const prompt = `You are an expert educational AI tutor. Analyze the following video transcript and generate exactly 5 multiple-choice questions.

CRITICAL RULE: You MUST write ALL output — questions, options, topics, and explanations — in ENGLISH ONLY, regardless of what language the transcript is in. Translate all concepts into English.

DIFFICULTY LEVEL: ${difficulty} (${difficultyGuide[difficulty]})

REQUIREMENTS:
- Questions must test conceptual understanding, not just memorization
- Each question must have exactly 4 options (A, B, C, D)
- Only one correct answer per question
- Explanation must be 2-3 sentences explaining WHY the correct answer is right
- Topic must be a short English phrase (max 4 words) identifying the concept tested
- Timestamp: find the approximate time in seconds in the video where this concept is explained. This is REQUIRED — look at the offset values in the transcript and use the closest one. Only use null if the transcript has no timing data at all.

TRANSCRIPT:
${transcript.slice(0, 15000)}

Respond ONLY with a valid JSON array. No markdown, no backticks, no explanation — just the JSON:
[
  {
    "questionText": "...",
    "optionA": "...",
    "optionB": "...",
    "optionC": "...",
    "optionD": "...",
    "correctAnswer": "A",
    "explanation": "...",
    "topic": "...",
    "timestamp": 120
  }
]`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("Failed to parse AI response");

  return JSON.parse(jsonMatch[0]) as GeneratedQuestion[];
}

export async function generateHint(
  questionText: string,
  options: string[],
  selectedAnswer: string
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

  const selectedOption = options[["A", "B", "C", "D"].indexOf(selectedAnswer)];

  const prompt = `You are a Socratic tutor. A student is unsure about their answer to a quiz question and has asked for a hint. You do NOT know whether their answer is right or wrong — do not assume either way.

Question: ${questionText}
All options: A) ${options[0]}  B) ${options[1]}  C) ${options[2]}  D) ${options[3]}
Student selected: ${selectedAnswer}) ${selectedOption}

Write a Socratic hint (2-3 sentences) that:
1. Makes the student think more deeply about the core concept the question is testing
2. Asks a guiding question that helps them reason through ALL the options carefully
3. Does NOT reveal, confirm, or deny which answer is correct — treat their selection as unknown

The hint must apply equally whether they are right or wrong. Write in English only. No formatting, just plain text.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}

export async function gradeExplanation(
  questionText: string,
  correctAnswer: string,
  correctOptionText: string,
  explanation: string,
  studentExplanation: string
): Promise<{ passed: boolean; feedback: string }> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });

  const prompt = `You are a strict but fair educational tutor grading a student's understanding.

The student got this quiz question WRONG and then had to explain why the correct answer is right.

Question: ${questionText}
Correct answer: ${correctAnswer}) ${correctOptionText}
Official explanation: ${explanation}

Student's explanation: "${studentExplanation}"

Evaluate if the student genuinely understands the concept — not just copied words, but shows real comprehension.

Respond ONLY with a valid JSON object, no markdown:
{
  "passed": true or false,
  "feedback": "2-3 sentences of specific feedback. If passed, affirm what they got right and add one interesting insight. If failed, point out exactly what's missing in their understanding and what they should think about."
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return { passed: false, feedback: "Could not evaluate your response. Please try again." };

  return JSON.parse(jsonMatch[0]) as { passed: boolean; feedback: string };
}
