"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Loader2,
  BarChart3,
  RotateCcw,
  Trophy,
  Target,
  AlertTriangle,
  Clock,
  ExternalLink,
  PenLine,
  ThumbsUp,
  ThumbsDown,
  Brain,
  Sparkles,
  Flame,
  Zap,
  Star,
  TrendingUp,
} from "lucide-react";

interface Question {
  id: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  topic?: string;
  timestamp?: number | null;
}

interface QuizData {
  sessionId: number;
  videoId: string;
  difficulty: string;
  questions: Question[];
  explainItBack?: boolean;
}

interface ResultItem {
  questionId: number;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
  topic: string | null;
  timestamp: number | null;
}

interface SubmitResponse {
  score: number;
  total: number;
  percentage: number;
  suggestedDifficulty: string;
  weakTopics: string[];
  results: ResultItem[];
  xpEarned: number;
  xpBreakdown: string[];
  newXP: number;
  newLevel: number;
  newLevelTitle: string;
  leveledUp: boolean;
  streak: number;
  streakBroken: boolean;
  longestStreak: number;
}

interface PerformanceData {
  totalSessions: number;
  completedSessions: number;
  avgScore: number;
  bestScore: number;
  overallAccuracy: number;
  totalHintsUsed: number;
  scoreHistory: { quiz: number; score: number; total: number; percentage: number; difficulty: string }[];
  difficultyBreakdown: { easy: number; medium: number; hard: number };
  weakTopics: { topic: string; wrongCount: number; totalAttempts: number; accuracy: number }[];
  allTopics: { topic: string; wrongCount: number; totalAttempts: number; accuracy: number }[];
  recentSessions: {
    id: number;
    videoId: string;
    score: number | null;
    total: number;
    difficulty: string;
    completedAt: string | null;
    percentage: number | null;
  }[];
  xp: number;
  level: number;
  levelTitle: string;
  levelProgressPct: number;
  xpIntoLevel: number;
  xpForNextLevel: number | null;
  nextLevelTitle: string | null;
  streak: number;
  longestStreak: number;
}

interface ExplainGrade {
  passed: boolean;
  feedback: string;
}

function QuizPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isPerformanceView = searchParams.get("view") === "performance";

  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [hints, setHints] = useState<Record<number, string>>({});
  const [hintLoading, setHintLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState<SubmitResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [perfLoading, setPerfLoading] = useState(false);

  // Explain It Back state
  const [phase, setPhase] = useState<"quiz" | "explain" | "results">("quiz");
  const [wrongQuestions, setWrongQuestions] = useState<ResultItem[]>([]);
  const [explainIndex, setExplainIndex] = useState(0);
  const [studentExplanation, setStudentExplanation] = useState("");
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<ExplainGrade | null>(null);
  const [grades, setGrades] = useState<Record<number, ExplainGrade>>({});
  const [xpPopup, setXpPopup] = useState<SubmitResponse | null>(null);

  useEffect(() => {
    if (isPerformanceView) {
      fetchPerformance();
      return;
    }
    const stored = sessionStorage.getItem("quizData");
    if (stored) {
      setQuizData(JSON.parse(stored));
    } else {
      router.push("/");
    }
  }, [isPerformanceView, router]);

  const fetchPerformance = async () => {
    setPerfLoading(true);
    try {
      const res = await fetch("/api/performance");
      const data = await res.json();
      setPerformance(data);
    } catch {
      toast.error("Failed to load performance data");
    } finally {
      setPerfLoading(false);
    }
  };

  const selectAnswer = (questionId: number, answer: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const requestHint = async (questionId: number) => {
    const userAnswer = answers[questionId];
    if (!userAnswer) {
      toast.error("Select an answer first to get a hint");
      return;
    }
    if (hints[questionId]) return;

    setHintLoading(true);
    try {
      const res = await fetch("/api/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId, userAnswer }),
      });
      const data = await res.json();
      setHints((prev) => ({ ...prev, [questionId]: data.hint }));
    } catch {
      toast.error("Failed to get hint");
    } finally {
      setHintLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!quizData) return;

    const unanswered = quizData.questions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      toast.error(`Please answer all questions (${unanswered.length} remaining)`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: quizData.sessionId,
          answers: Object.entries(answers).map(([questionId, userAnswer]) => ({
            questionId: parseInt(questionId),
            userAnswer,
          })),
        }),
      });
      const data: SubmitResponse = await res.json();
      setResults(data);
      setSubmitted(true);
      setXpPopup(data);
      setTimeout(() => setXpPopup(null), 5000);

      // If Explain It Back is on and there are wrong answers, go to explain phase
      if (quizData.explainItBack) {
        const wrong = data.results.filter((r) => !r.isCorrect);
        if (wrong.length > 0) {
          setWrongQuestions(wrong);
          setExplainIndex(0);
          setStudentExplanation("");
          setGrade(null);
          setPhase("explain");
          return;
        }
      }

      setPhase("results");
      setCurrentQ(0);
    } catch {
      toast.error("Failed to submit answers");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGradeExplanation = async () => {
    if (!studentExplanation.trim()) {
      toast.error("Please write your explanation first");
      return;
    }
    if (studentExplanation.trim().split(" ").length < 5) {
      toast.error("Please write at least a few sentences");
      return;
    }

    setGrading(true);
    try {
      const current = wrongQuestions[explainIndex];
      const res = await fetch("/api/grade-explanation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: current.questionId,
          studentExplanation: studentExplanation.trim(),
        }),
      });
      const data: ExplainGrade = await res.json();
      setGrade(data);
      setGrades((prev) => ({ ...prev, [current.questionId]: data }));
    } catch {
      toast.error("Failed to grade explanation");
    } finally {
      setGrading(false);
    }
  };

  const handleNextExplanation = () => {
    if (explainIndex < wrongQuestions.length - 1) {
      setExplainIndex((i) => i + 1);
      setStudentExplanation("");
      setGrade(null);
    } else {
      setPhase("results");
      setCurrentQ(0);
    }
  };

  const formatTimestamp = (seconds: number | null | undefined) => {
    if (!seconds) return null;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // ─── Performance View ────────────────────────────────────────────────────────
  if (isPerformanceView) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
        <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => router.push("/")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span className="font-bold text-lg">My Performance</span>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-4 py-8">
          {perfLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !performance || performance.completedSessions === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="bg-slate-100 rounded-2xl p-6">
                <BarChart3 className="h-12 w-12 text-slate-300" />
              </div>
              <h3 className="font-bold text-slate-700 text-lg">No data yet</h3>
              <p className="text-slate-400 text-sm text-center max-w-xs">
                Complete your first quiz to start tracking your learning progress
              </p>
              <Button onClick={() => router.push("/")}>Start a Quiz</Button>
            </div>
          ) : (
            <div className="space-y-6">

              {/* ── XP & Streak Hero ── */}
              <div className="grid md:grid-cols-2 gap-4">

                {/* XP & Level card */}
                <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-white p-5 shadow-lg">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="text-xs text-slate-400 mb-0.5">Current Level</div>
                      <div className="text-2xl font-bold">{performance.level}</div>
                      <div className="text-sm text-yellow-300 font-medium">{performance.levelTitle}</div>
                    </div>
                    <div className="bg-yellow-400/15 rounded-2xl p-3">
                      <Zap className="h-8 w-8 text-yellow-400 fill-yellow-400" />
                    </div>
                  </div>
                  <div className="mb-2 flex justify-between text-xs text-slate-400">
                    <span>{performance.xpIntoLevel} XP</span>
                    {performance.xpForNextLevel && (
                      <span>{performance.xpForNextLevel} XP to {performance.nextLevelTitle}</span>
                    )}
                    {!performance.xpForNextLevel && <span>Max Level 🏆</span>}
                  </div>
                  <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-yellow-400 to-yellow-300 transition-all"
                      style={{ width: `${performance.levelProgressPct}%` }}
                    />
                  </div>
                  <div className="mt-3 text-xs text-slate-400">{performance.xp} total XP earned</div>
                </div>

                {/* Streak card */}
                <div className={`rounded-2xl p-5 shadow-lg text-white ${
                  performance.streak >= 7
                    ? "bg-gradient-to-br from-orange-500 to-red-500"
                    : performance.streak >= 3
                    ? "bg-gradient-to-br from-orange-400 to-orange-600"
                    : performance.streak >= 1
                    ? "bg-gradient-to-br from-amber-400 to-orange-500"
                    : "bg-gradient-to-br from-slate-600 to-slate-700"
                }`}>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="text-xs text-white/70 mb-0.5">Current Streak</div>
                      <div className="text-5xl font-black">{performance.streak}</div>
                      <div className="text-sm font-medium text-white/90">
                        {performance.streak === 0
                          ? "Take a quiz to start!"
                          : performance.streak === 1
                          ? "day — keep going!"
                          : `days — you're on fire!`}
                      </div>
                    </div>
                    <Flame className={`h-14 w-14 ${performance.streak > 0 ? "text-white fill-white/80" : "text-white/30"}`} />
                  </div>
                  <div className="flex items-center gap-2 bg-black/20 rounded-xl px-3 py-2">
                    <TrendingUp className="h-3.5 w-3.5 text-white/70" />
                    <span className="text-xs text-white/70">Longest streak: </span>
                    <span className="text-xs font-bold text-white">{performance.longestStreak} days</span>
                  </div>
                </div>
              </div>

              {/* ── Stat Cards ── */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  {
                    label: "Quizzes Done",
                    value: performance.completedSessions,
                    icon: Trophy,
                    color: "text-amber-500",
                    bg: "bg-amber-50",
                  },
                  {
                    label: "Avg Score",
                    value: `${performance.avgScore}/5`,
                    icon: Target,
                    color: "text-blue-500",
                    bg: "bg-blue-50",
                  },
                  {
                    label: "Best Score",
                    value: `${performance.bestScore}/5`,
                    icon: Sparkles,
                    color: "text-green-500",
                    bg: "bg-green-50",
                  },
                  {
                    label: "Overall Accuracy",
                    value: `${performance.overallAccuracy}%`,
                    icon: Target,
                    color: "text-violet-500",
                    bg: "bg-violet-50",
                  },
                ].map((stat) => (
                  <Card key={stat.label} className="border-slate-200">
                    <CardContent className="pt-5 pb-4">
                      <div className={`w-9 h-9 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
                        <stat.icon className={`h-4.5 w-4.5 ${stat.color}`} />
                      </div>
                      <div className="text-2xl font-bold text-slate-800">{stat.value}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{stat.label}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* ── Score History Chart + Difficulty Breakdown ── */}
              <div className="grid md:grid-cols-3 gap-4">

                {/* Score history */}
                {performance.scoreHistory.length > 1 && (
                  <Card className="md:col-span-2 border-slate-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold text-slate-700">Score History</CardTitle>
                      <CardDescription className="text-xs">Your last {performance.scoreHistory.length} quizzes</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-end gap-2 h-28">
                        {performance.scoreHistory.map((s, i) => (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1">
                            <span className="text-xs font-semibold text-slate-500">{s.score}/{s.total}</span>
                            <div className="w-full rounded-t-md transition-all" style={{
                              height: `${Math.max(8, (s.score / s.total) * 80)}px`,
                              background: s.percentage >= 80
                                ? "#22c55e"
                                : s.percentage >= 50
                                ? "#f59e0b"
                                : "#ef4444",
                            }} />
                            <span className="text-xs text-slate-300">Q{s.quiz}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center gap-3 mt-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-green-500 inline-block"/>≥80%</span>
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block"/>50–79%</span>
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block"/>&lt;50%</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Difficulty Breakdown */}
                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-slate-700">Difficulty Mix</CardTitle>
                    <CardDescription className="text-xs">Quizzes taken by level</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { label: "Easy", key: "easy", color: "bg-green-400", text: "text-green-700", bg: "bg-green-50" },
                      { label: "Medium", key: "medium", color: "bg-amber-400", text: "text-amber-700", bg: "bg-amber-50" },
                      { label: "Hard", key: "hard", color: "bg-red-400", text: "text-red-700", bg: "bg-red-50" },
                    ].map((d) => {
                      const count = performance.difficultyBreakdown[d.key as keyof typeof performance.difficultyBreakdown];
                      const total = performance.completedSessions;
                      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                      return (
                        <div key={d.key}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className={`font-medium ${d.text}`}>{d.label}</span>
                            <span className="text-slate-400">{count} quiz{count !== 1 ? "zes" : ""}</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div className={`h-full rounded-full ${d.color} transition-all`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                    <div className="flex items-center gap-1.5 pt-1 text-xs text-slate-400">
                      <Lightbulb className="h-3.5 w-3.5 text-slate-300" />
                      {performance.totalHintsUsed} hint{performance.totalHintsUsed !== 1 ? "s" : ""} used total
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* ── Topics Accuracy ── */}
              {performance.allTopics.length > 0 && (
                <Card className="border-slate-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                      <Brain className="h-4 w-4 text-primary" />
                      Topic Accuracy
                    </CardTitle>
                    <CardDescription className="text-xs">How well you know each concept</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {performance.allTopics.map((t) => (
                        <div key={t.topic} className="flex items-center gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium text-slate-700 truncate max-w-[160px]">{t.topic}</span>
                              <span className={`font-semibold ml-2 flex-shrink-0 ${
                                t.accuracy >= 70 ? "text-green-600" : t.accuracy >= 40 ? "text-amber-600" : "text-red-500"
                              }`}>{t.accuracy}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  t.accuracy >= 70 ? "bg-green-400" : t.accuracy >= 40 ? "bg-amber-400" : "bg-red-400"
                                }`}
                                style={{ width: `${t.accuracy}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-xs text-slate-300 flex-shrink-0">{t.totalAttempts}q</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* ── Weak Topics ── */}
              {performance.weakTopics.length > 0 && (
                <Card className="border-red-100">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      <span className="text-red-700">Needs Review</span>
                    </CardTitle>
                    <CardDescription className="text-xs">Topics you&apos;ve gotten wrong 2+ times</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {performance.weakTopics.map((t) => (
                        <div key={t.topic} className="flex items-center gap-3 bg-red-50 rounded-lg px-4 py-3">
                          <XCircle className="h-4 w-4 text-red-400 flex-shrink-0" />
                          <span className="flex-1 text-sm font-medium text-red-800">{t.topic}</span>
                          <div className="flex items-center gap-2 text-xs text-red-500">
                            <span>{t.wrongCount} wrong</span>
                            <span className="text-red-300">·</span>
                            <span>{t.totalAttempts} attempts</span>
                            <span className="font-semibold text-red-600 bg-red-100 px-1.5 py-0.5 rounded">
                              {t.accuracy}% acc
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* ── Recent Sessions ── */}
              <Card className="border-slate-200">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold text-slate-700">Recent Quizzes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {performance.recentSessions.map((s) => {
                      const pct = s.percentage ?? 0;
                      const color = pct >= 80 ? "text-green-600 bg-green-50 border-green-200"
                        : pct >= 50 ? "text-amber-600 bg-amber-50 border-amber-200"
                        : "text-red-600 bg-red-50 border-red-200";
                      const barColor = pct >= 80 ? "bg-green-400" : pct >= 50 ? "bg-amber-400" : "bg-red-400";
                      return (
                        <div key={s.id} className="flex items-center gap-4 bg-slate-50 hover:bg-slate-100 transition-colors rounded-xl px-4 py-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1.5">
                              <span className="text-xs text-slate-500 font-mono truncate max-w-[160px]">{s.videoId}</span>
                              <Badge variant="outline" className={`text-xs capitalize flex-shrink-0 ${
                                s.difficulty === "easy" ? "border-green-200 text-green-600"
                                : s.difficulty === "hard" ? "border-red-200 text-red-600"
                                : "border-amber-200 text-amber-600"
                              }`}>
                                {s.difficulty}
                              </Badge>
                            </div>
                            {s.score !== null && (
                              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                              </div>
                            )}
                          </div>
                          {s.score !== null ? (
                            <div className={`text-sm font-bold px-2.5 py-1 rounded-lg border flex-shrink-0 ${color}`}>
                              {s.score}/{s.total}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-300 flex-shrink-0">Incomplete</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

            </div>
          )}
        </main>
      </div>
    );
  }

  if (!quizData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const totalQ = quizData.questions.length;
  const answeredCount = Object.keys(answers).length;

  // ─── Explain It Back Phase ───────────────────────────────────────────────────
  if (phase === "explain" && results) {
    const current = wrongQuestions[explainIndex];
    const currentQuestion = quizData.questions.find((q) => q.id === current.questionId)!;
    const passedCount = Object.values(grades).filter((g) => g.passed).length;

    return (
      <div className="min-h-screen bg-gradient-to-b from-violet-50 to-white">
        <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PenLine className="h-5 w-5 text-violet-600" />
              <span className="font-bold">Explain It Back</span>
              <Badge className="bg-violet-100 text-violet-700 border-0 text-xs">
                {explainIndex + 1} of {wrongQuestions.length}
              </Badge>
            </div>
            <div className="text-sm text-slate-500">
              {passedCount}/{wrongQuestions.length} understood
            </div>
          </div>
          <div className="max-w-3xl mx-auto px-4 pb-2">
            <Progress
              value={((explainIndex) / wrongQuestions.length) * 100}
              className="h-1.5 bg-violet-100"
            />
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">

          {/* Intro banner */}
          <div className="bg-violet-50 border border-violet-200 rounded-xl px-5 py-4">
            <p className="text-sm text-violet-700 font-medium flex items-center gap-2">
              <PenLine className="h-4 w-4" />
              You got this question wrong. Explain why the correct answer is right — in your own words.
            </p>
            <p className="text-xs text-violet-500 mt-1">
              Don&apos;t copy the explanation — Gemini will check if you actually understand it.
            </p>
          </div>

          {/* Question recap */}
          <Card className="border-slate-200">
            <CardHeader>
              <div className="flex items-center gap-2 mb-1">
                <XCircle className="h-4 w-4 text-red-500" />
                <Badge variant="outline" className="text-xs">You answered: {current.userAnswer}</Badge>
                <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                  Correct: {current.correctAnswer}
                </Badge>
              </div>
              <CardTitle className="text-base leading-relaxed">
                {currentQuestion.questionText}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(["A", "B", "C", "D"] as const).map((opt) => {
                const optKey = `option${opt}` as keyof Question;
                const isCorrect = opt === current.correctAnswer;
                const isWrong = opt === current.userAnswer;
                return (
                  <div
                    key={opt}
                    className={`flex items-center gap-3 rounded-lg border-2 px-4 py-2.5 text-sm ${
                      isCorrect
                        ? "border-green-300 bg-green-50 text-green-800"
                        : isWrong
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-slate-100 bg-slate-50 text-slate-500"
                    }`}
                  >
                    <span className="font-bold w-5">{opt}.</span>
                    <span className="flex-1">{currentQuestion[optKey] as string}</span>
                    {isCorrect && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                    {isWrong && <XCircle className="h-4 w-4 text-red-400" />}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Explanation input */}
          <Card className="border-violet-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <PenLine className="h-4 w-4 text-violet-600" />
                Your Explanation
              </CardTitle>
              <CardDescription>
                Why is {current.correctAnswer}) the correct answer? Explain the concept in your own words.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Type your explanation here... (e.g. 'The correct answer is B because...')"
                value={studentExplanation}
                onChange={(e) => {
                  setStudentExplanation(e.target.value);
                  if (grade) setGrade(null);
                }}
                className="min-h-[120px] text-sm resize-none border-violet-200 focus:border-violet-400"
                disabled={!!grade}
              />

              {/* Grade result */}
              {grade && (
                <div
                  className={`rounded-xl border-2 p-4 space-y-2 ${
                    grade.passed
                      ? "border-green-300 bg-green-50"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {grade.passed ? (
                      <ThumbsUp className="h-5 w-5 text-green-600" />
                    ) : (
                      <ThumbsDown className="h-5 w-5 text-red-500" />
                    )}
                    <span
                      className={`font-semibold text-sm ${
                        grade.passed ? "text-green-700" : "text-red-700"
                      }`}
                    >
                      {grade.passed ? "Good understanding!" : "Not quite there yet"}
                    </span>
                  </div>
                  <p className={`text-sm ${grade.passed ? "text-green-700" : "text-red-600"}`}>
                    {grade.feedback}
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              {!grade ? (
                <Button
                  onClick={handleGradeExplanation}
                  disabled={grading || !studentExplanation.trim()}
                  className="w-full bg-violet-600 hover:bg-violet-700"
                >
                  {grading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Gemini is reading your explanation...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Submit Explanation
                    </>
                  )}
                </Button>
              ) : (
                <Button
                  onClick={handleNextExplanation}
                  className="w-full"
                  variant={grade.passed ? "default" : "outline"}
                >
                  {explainIndex < wrongQuestions.length - 1 ? (
                    <>
                      Next Question
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  ) : (
                    <>
                      See My Results
                      <Trophy className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              )}
            </CardFooter>
          </Card>
        </main>
      </div>
    );
  }

  // ─── Results View ────────────────────────────────────────────────────────────
  if (phase === "results" && results) {
    const question = quizData.questions[currentQ];
    const resultForQ = results.results.find((r) => r.questionId === question.id);
    const explainGrade = grades[question.id];
    const passedExplainCount = Object.values(grades).filter((g) => g.passed).length;

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">

        {/* ── XP Popup ── */}
        {xpPopup && (
          <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in duration-500">
            <div className="bg-slate-900 text-white rounded-2xl shadow-2xl px-5 py-4 min-w-[260px]">
              {xpPopup.leveledUp && (
                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-slate-700">
                  <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                  <span className="font-bold text-yellow-300">Level Up! → {xpPopup.newLevelTitle}</span>
                </div>
              )}
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-yellow-400/20 rounded-xl p-2">
                  <Zap className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                </div>
                <div>
                  <div className="text-xl font-bold text-yellow-300">+{xpPopup.xpEarned} XP</div>
                  <div className="text-xs text-slate-400">{xpPopup.newXP} XP total</div>
                </div>
                {xpPopup.streak >= 2 && (
                  <div className="ml-auto flex items-center gap-1 bg-orange-500/20 px-2.5 py-1 rounded-lg">
                    <Flame className="h-4 w-4 text-orange-400 fill-orange-400" />
                    <span className="text-sm font-bold text-orange-300">{xpPopup.streak}</span>
                  </div>
                )}
              </div>
              <div className="space-y-1">
                {xpPopup.xpBreakdown.map((line, i) => (
                  <div key={i} className="text-xs text-slate-400">{line}</div>
                ))}
              </div>
              {xpPopup.streakBroken && (
                <div className="mt-3 pt-3 border-t border-slate-700 text-xs text-slate-400">
                  😞 Streak reset — come back tomorrow to rebuild it!
                </div>
              )}
            </div>
          </div>
        )}

        <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-bold">Results</span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push("/quiz?view=performance")}>
                <BarChart3 className="h-4 w-4 mr-1" />
                Performance
              </Button>
              <Button size="sm" onClick={() => router.push("/")}>
                <RotateCcw className="h-4 w-4 mr-1" />
                New Quiz
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
          {/* Score Summary */}
          <Card
            className={`border-2 ${
              results.percentage >= 80
                ? "border-green-200 bg-green-50/50"
                : results.percentage >= 50
                ? "border-amber-200 bg-amber-50/50"
                : "border-red-200 bg-red-50/50"
            }`}
          >
            <CardContent className="pt-6 text-center">
              <div className="text-5xl font-bold mb-2">
                {results.score}/{results.total}
              </div>
              <div className="text-lg text-slate-600 mb-3">
                {results.percentage >= 80
                  ? "Excellent work!"
                  : results.percentage >= 50
                  ? "Good effort!"
                  : "Keep practicing!"}
              </div>
              <Progress value={results.percentage} className="h-3 max-w-xs mx-auto mb-3" />
              <div className="flex items-center justify-center gap-4 text-sm text-slate-500">
                <span>Score: {results.percentage}%</span>
                <span>
                  Suggested next difficulty:{" "}
                  <Badge variant="outline" className="capitalize">
                    {results.suggestedDifficulty}
                  </Badge>
                </span>
              </div>

              {/* Explain It Back summary */}
              {quizData.explainItBack && wrongQuestions.length > 0 && (
                <div className="mt-4 bg-violet-50 rounded-lg p-3 border border-violet-200">
                  <p className="text-sm font-medium text-violet-700 flex items-center justify-center gap-1">
                    <PenLine className="h-3.5 w-3.5" />
                    Explain It Back: {passedExplainCount}/{wrongQuestions.length} concepts understood
                  </p>
                </div>
              )}

              {results.weakTopics.length > 0 && (
                <div className="mt-4 bg-red-50 rounded-lg p-3">
                  <p className="text-sm font-medium text-red-700 mb-1">
                    <AlertTriangle className="h-3.5 w-3.5 inline mr-1" />
                    Repeated mistakes detected in:
                  </p>
                  <div className="flex flex-wrap gap-1 justify-center">
                    {results.weakTopics.map((t) => (
                      <Badge key={t} variant="destructive" className="text-xs">{t}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Video Timestamps Panel */}
          {quizData.questions.some((q) => q.timestamp) && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
                <div className="bg-red-100 rounded-lg p-1.5">
                  <Clock className="h-4 w-4 text-red-500" />
                </div>
                <div>
                  <p className="font-semibold text-slate-800 text-sm">Revisit in Video</p>
                  <p className="text-xs text-slate-400">Jump to where each concept was explained</p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {quizData.questions.map((q, i) => {
                  const r = results.results.find((r) => r.questionId === q.id);
                  if (!q.timestamp) return null;
                  return (
                    <a
                      key={q.id}
                      href={`https://youtube.com/watch?v=${quizData.videoId}&t=${Math.floor(q.timestamp)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors group"
                    >
                      <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        r?.isCorrect
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-600"
                      }`}>
                        {i + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-700 truncate">{q.questionText}</p>
                        {q.topic && (
                          <p className="text-xs text-slate-400 mt-0.5">{q.topic}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs font-mono font-semibold bg-slate-100 group-hover:bg-red-50 group-hover:text-red-600 text-slate-500 px-2 py-1 rounded-md transition-colors">
                          {formatTimestamp(q.timestamp)}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-slate-300 group-hover:text-red-400 transition-colors" />
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {/* Question Navigation */}
          <div className="flex gap-2 justify-center flex-wrap">
            {quizData.questions.map((q, i) => {
              const r = results.results.find((r) => r.questionId === q.id);
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentQ(i)}
                  className={`w-10 h-10 rounded-lg text-sm font-medium transition-all border-2 ${
                    currentQ === i ? "ring-2 ring-primary ring-offset-2" : ""
                  } ${
                    r?.isCorrect
                      ? "bg-green-100 border-green-300 text-green-700"
                      : "bg-red-100 border-red-300 text-red-700"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          {/* Current Question Result */}
          {resultForQ && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 mb-1">
                  {resultForQ.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-500" />
                  )}
                  <Badge variant="outline" className="text-xs">
                    Q{currentQ + 1} of {totalQ}
                  </Badge>
                  {resultForQ.topic && (
                    <Badge variant="secondary" className="text-xs">{resultForQ.topic}</Badge>
                  )}
                </div>
                <CardTitle className="text-base leading-relaxed">
                  {question.questionText}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(["A", "B", "C", "D"] as const).map((opt) => {
                  const optKey = `option${opt}` as keyof Question;
                  const isCorrect = opt === resultForQ.correctAnswer;
                  const isUserChoice = opt === resultForQ.userAnswer;
                  return (
                    <div
                      key={opt}
                      className={`flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-sm ${
                        isCorrect
                          ? "border-green-300 bg-green-50 text-green-800"
                          : isUserChoice && !resultForQ.isCorrect
                          ? "border-red-300 bg-red-50 text-red-800"
                          : "border-slate-100 bg-slate-50 text-slate-600"
                      }`}
                    >
                      <span className="font-bold w-6">{opt}.</span>
                      <span className="flex-1">{question[optKey] as string}</span>
                      {isCorrect && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                      {isUserChoice && !isCorrect && <XCircle className="h-4 w-4 text-red-500" />}
                    </div>
                  );
                })}

                <div className="mt-4 bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm font-medium text-blue-800 mb-1">
                    <Lightbulb className="h-3.5 w-3.5 inline mr-1" />
                    Explanation
                  </p>
                  <p className="text-sm text-blue-700">{resultForQ.explanation}</p>
                </div>

                {/* Explain It Back grade for this question */}
                {explainGrade && (
                  <div
                    className={`rounded-lg p-4 border-2 ${
                      explainGrade.passed
                        ? "border-green-200 bg-green-50"
                        : "border-orange-200 bg-orange-50"
                    }`}
                  >
                    <p className={`text-sm font-medium mb-1 flex items-center gap-1 ${explainGrade.passed ? "text-green-700" : "text-orange-700"}`}>
                      <PenLine className="h-3.5 w-3.5" />
                      Your Explanation — {explainGrade.passed ? "Understood ✓" : "Needs Review"}
                    </p>
                    <p className={`text-sm ${explainGrade.passed ? "text-green-600" : "text-orange-600"}`}>
                      {explainGrade.feedback}
                    </p>
                  </div>
                )}


              </CardContent>
              <CardFooter className="flex justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentQ === 0}
                  onClick={() => setCurrentQ((p) => p - 1)}
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentQ === totalQ - 1}
                  onClick={() => setCurrentQ((p) => p + 1)}
                >
                  Next
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </CardFooter>
            </Card>
          )}
        </main>
      </div>
    );
  }

  // ─── Quiz View ───────────────────────────────────────────────────────────────
  const question = quizData.questions[currentQ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <span className="font-bold">Quiz</span>
            <Badge variant="outline" className="capitalize text-xs">
              {quizData.difficulty}
            </Badge>
            {quizData.explainItBack && (
              <Badge className="bg-violet-100 text-violet-700 border-0 text-xs flex items-center gap-1">
                <PenLine className="h-3 w-3" />
                Explain It Back ON
              </Badge>
            )}
          </div>
          <div className="text-sm text-slate-500">{answeredCount}/{totalQ} answered</div>
        </div>
        <div className="max-w-3xl mx-auto px-4 pb-2">
          <Progress value={(answeredCount / totalQ) * 100} className="h-1.5" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Question Navigation */}
        <div className="flex gap-2 justify-center">
          {quizData.questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => setCurrentQ(i)}
              className={`w-10 h-10 rounded-lg text-sm font-medium transition-all border-2 ${
                currentQ === i
                  ? "bg-primary text-primary-foreground border-primary"
                  : answers[q.id]
                  ? "bg-green-100 border-green-300 text-green-700"
                  : "bg-white border-slate-200 text-slate-500 hover:border-slate-300"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        {/* Question Card */}
        <Card className="shadow-md">
          <CardHeader>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="text-xs">
                Question {currentQ + 1} of {totalQ}
              </Badge>
              {question.topic && (
                <Badge variant="secondary" className="text-xs">{question.topic}</Badge>
              )}
              {question.timestamp && (
                <Badge variant="secondary" className="text-xs flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatTimestamp(question.timestamp)}
                </Badge>
              )}
            </div>
            <CardTitle className="text-lg leading-relaxed">
              {question.questionText}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(["A", "B", "C", "D"] as const).map((opt) => {
              const optKey = `option${opt}` as keyof Question;
              const isSelected = answers[question.id] === opt;
              return (
                <button
                  key={opt}
                  onClick={() => selectAnswer(question.id, opt)}
                  className={`w-full flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-sm text-left transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 text-primary font-medium"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex items-center justify-center w-7 h-7 rounded-full border-2 text-xs font-bold ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-slate-300 text-slate-400"
                    }`}
                  >
                    {opt}
                  </span>
                  <span className="flex-1">{question[optKey] as string}</span>
                </button>
              );
            })}
          </CardContent>

          {/* Socratic Hint */}
          <CardFooter className="flex flex-col gap-3">
            {answers[question.id] && !hints[question.id] && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => requestHint(question.id)}
                disabled={hintLoading}
                className="w-full"
              >
                {hintLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Lightbulb className="h-4 w-4 mr-2 text-amber-500" />
                )}
                Not sure? Get a Socratic Hint
              </Button>
            )}

            {hints[question.id] && (
              <div className="w-full bg-amber-50 rounded-lg p-4 border border-amber-200 space-y-3">
                <p className="text-sm font-medium text-amber-800">
                  <Lightbulb className="h-3.5 w-3.5 inline mr-1" />
                  Socratic Hint
                </p>
                <p className="text-sm text-amber-700">{hints[question.id]}</p>
                <p className="text-xs text-amber-500 italic">
                  Think about the hint above, then change your answer if needed.
                </p>
              </div>
            )}

            {/* Navigation */}
            <div className="w-full flex justify-between">
              <Button
                variant="outline"
                size="sm"
                disabled={currentQ === 0}
                onClick={() => setCurrentQ((p) => p - 1)}
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>

              {currentQ < totalQ - 1 ? (
                <Button size="sm" onClick={() => setCurrentQ((p) => p + 1)}>
                  Next
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  disabled={submitting || answeredCount < totalQ}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 mr-1" />
                  )}
                  Submit Quiz
                </Button>
              )}
            </div>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <QuizPageContent />
    </Suspense>
  );
}
