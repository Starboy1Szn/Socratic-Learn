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
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const difficultyGuide = {
    easy: "basic recall and simple understanding",
    medium: "conceptual understanding and application",
    hard: "analysis, evaluation, and complex application",
  };

  const prompt = `You are an expert educational AI tutor. Analyze the following video transcript and generate exactly 5 multiple-choice questions.

DIFFICULTY LEVEL: ${difficulty} (${difficultyGuide[difficulty]})

REQUIREMENTS:
- Questions must test conceptual understanding, not just memorization
- Each question must have exactly 4 options (A, B, C, D)
- Only one correct answer per question
- Include a short explanation for each correct answer
- Identify the key topic/concept each question tests
- If possible, identify the approximate timestamp (in seconds) where the concept appears in the transcript

TRANSCRIPT:
${transcript.slice(0, 15000)}

Respond ONLY with valid JSON in this exact format:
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
    "timestamp": null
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
  correctAnswer: string,
  userWrongAnswer: string
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `You are a Socratic tutor. A student answered a question incorrectly. 
DO NOT reveal the correct answer. Instead, provide a guiding hint that helps them think through the problem.

Question: ${questionText}
Options: A) ${options[0]}, B) ${options[1]}, C) ${options[2]}, D) ${options[3]}
Student chose: ${userWrongAnswer}
(The correct answer is ${correctAnswer}, but DO NOT mention this)

Provide a brief, encouraging Socratic hint (2-3 sentences) that:
1. Gently explains why their choice might not be right
2. Points them toward the correct reasoning
3. Encourages them to reconsider

Respond with ONLY the hint text, no formatting.`;

  const result = await model.generateContent(prompt);
  return result.response.text().trim();
}
