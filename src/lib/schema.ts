import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const quizSessions = sqliteTable("quiz_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  videoId: text("video_id").notNull(),
  videoTitle: text("video_title"),
  difficulty: text("difficulty").notNull().default("medium"), // easy, medium, hard
  score: integer("score"),
  totalQuestions: integer("total_questions").notNull().default(5),
  completedAt: text("completed_at"),
  createdAt: text("created_at").notNull().default("(datetime('now'))"),
});

export const questions = sqliteTable("questions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => quizSessions.id),
  questionText: text("question_text").notNull(),
  optionA: text("option_a").notNull(),
  optionB: text("option_b").notNull(),
  optionC: text("option_c").notNull(),
  optionD: text("option_d").notNull(),
  correctAnswer: text("correct_answer").notNull(), // A, B, C, D
  explanation: text("explanation").notNull(),
  topic: text("topic"), // key concept the question tests
  timestamp: real("timestamp"), // video timestamp in seconds
  userAnswer: text("user_answer"),
  isCorrect: integer("is_correct", { mode: "boolean" }),
  hintUsed: integer("hint_used", { mode: "boolean" }).default(false),
});

export const performanceLog = sqliteTable("performance_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  videoId: text("video_id").notNull(),
  topic: text("topic").notNull(),
  wrongCount: integer("wrong_count").notNull().default(0),
  totalAttempts: integer("total_attempts").notNull().default(0),
  lastAttemptAt: text("last_attempt_at").notNull().default("(datetime('now'))"),
});
