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
}

interface PerformanceData {
  totalSessions: number;
  completedSessions: number;
  avgScore: number;
  weakTopics: { topic: string; wrongCount: number; totalAttempts: number }[];
  recentSessions: {
    id: number;
    videoId: string;
    score: number | null;
    total: number;
    difficulty: string;
    completedAt: string | null;
  }[];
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
    if (hints[questionId]) return; // Already have hint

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
      const data = await res.json();
      setResults(data);
      setSubmitted(true);
      setCurrentQ(0);
    } catch {
      toast.error("Failed to submit answers");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimestamp = (seconds: number | null | undefined) => {
    if (!seconds) return null;
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // Performance View
  if (isPerformanceView) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
        <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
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

        <main className="max-w-4xl mx-auto px-4 py-8">
          {perfLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : !performance || performance.totalSessions === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <BarChart3 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-700 mb-2">No Data Yet</h3>
                <p className="text-slate-500 text-sm mb-4">
                  Complete your first quiz to see performance data
                </p>
                <Button onClick={() => router.push("/")}>Start a Quiz</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Trophy className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">{performance.completedSessions}</div>
                    <div className="text-sm text-slate-500">Quizzes Completed</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Target className="h-8 w-8 text-green-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">{performance.avgScore}/5</div>
                    <div className="text-sm text-slate-500">Average Score</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6 text-center">
                    <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold">{performance.weakTopics.length}</div>
                    <div className="text-sm text-slate-500">Weak Topics</div>
                  </CardContent>
                </Card>
              </div>

              {/* Weak Topics (Misconceptions) */}
              {performance.weakTopics.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      Misconception Detection - Topics to Review
                    </CardTitle>
                    <CardDescription>
                      These topics have been answered incorrectly multiple times
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {performance.weakTopics.map((t) => (
                        <div
                          key={t.topic}
                          className="flex items-center justify-between bg-red-50 rounded-lg px-4 py-3"
                        >
                          <span className="font-medium text-sm text-red-800">
                            {t.topic}
                          </span>
                          <span className="text-xs text-red-600">
                            {t.wrongCount} wrong / {t.totalAttempts} attempts
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Recent Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Recent Quizzes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {performance.recentSessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-3"
                      >
                        <div>
                          <span className="text-sm font-medium">{s.videoId}</span>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs capitalize">
                              {s.difficulty}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          {s.score !== null ? (
                            <span className="font-bold text-lg">
                              {s.score}/{s.total}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-sm">Incomplete</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>
    );
  }

  // No quiz data
  if (!quizData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const question = quizData.questions[currentQ];
  const totalQ = quizData.questions.length;
  const answeredCount = Object.keys(answers).length;

  // Results View
  if (submitted && results) {
    const resultForQ = results.results.find((r) => r.questionId === question.id);

    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
        <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              <span className="font-bold">Results</span>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/quiz?view=performance")}
              >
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
              {results.weakTopics.length > 0 && (
                <div className="mt-4 bg-red-50 rounded-lg p-3">
                  <p className="text-sm font-medium text-red-700 mb-1">
                    <AlertTriangle className="h-3.5 w-3.5 inline mr-1" />
                    Repeated mistakes detected in:
                  </p>
                  <div className="flex flex-wrap gap-1 justify-center">
                    {results.weakTopics.map((t) => (
                      <Badge key={t} variant="destructive" className="text-xs">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Question Navigation for Results */}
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
                    <Badge variant="secondary" className="text-xs">
                      {resultForQ.topic}
                    </Badge>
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
                      {isUserChoice && !isCorrect && (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  );
                })}

                {/* Explanation */}
                <div className="mt-4 bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm font-medium text-blue-800 mb-1">
                    <Lightbulb className="h-3.5 w-3.5 inline mr-1" />
                    Explanation
                  </p>
                  <p className="text-sm text-blue-700">{resultForQ.explanation}</p>
                </div>

                {/* Timestamp Reinforcement */}
                {resultForQ.timestamp && (
                  <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-4 py-2 border">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-600">
                      This concept appears at{" "}
                      <strong>{formatTimestamp(resultForQ.timestamp)}</strong> in the
                      video
                    </span>
                    <a
                      href={`https://youtube.com/watch?v=${quizData.videoId}&t=${Math.floor(resultForQ.timestamp)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto text-primary hover:underline text-sm flex items-center gap-1"
                    >
                      Watch <ExternalLink className="h-3 w-3" />
                    </a>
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

  // Quiz View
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
          </div>
          <div className="text-sm text-slate-500">
            {answeredCount}/{totalQ} answered
          </div>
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
                <Badge variant="secondary" className="text-xs">
                  {question.topic}
                </Badge>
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
              <div className="w-full bg-amber-50 rounded-lg p-4 border border-amber-200">
                <p className="text-sm font-medium text-amber-800 mb-1">
                  <Lightbulb className="h-3.5 w-3.5 inline mr-1" />
                  Socratic Hint
                </p>
                <p className="text-sm text-amber-700">{hints[question.id]}</p>
                <p className="text-xs text-amber-500 mt-2 italic">
                  Think about this hint, then you can change your answer above.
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
                <Button
                  size="sm"
                  onClick={() => setCurrentQ((p) => p + 1)}
                >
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
