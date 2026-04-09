"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import {
  BookOpen,
  Brain,
  Lightbulb,
  BarChart3,
  Youtube,
  Loader2,
  ArrowRight,
  Sparkles,
  PenLine,
} from "lucide-react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [explainItBack, setExplainItBack] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleGenerate = async () => {
    if (!url.trim()) {
      toast.error("Please enter a YouTube URL");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, difficulty }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Something went wrong");
        return;
      }

      sessionStorage.setItem("quizData", JSON.stringify({ ...data, explainItBack }));
      router.push("/quiz");
    } catch {
      toast.error("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: Brain,
      title: "AI-Powered Questions",
      description:
        "Gemini AI analyzes video content and generates conceptual MCQs that test real understanding",
    },
    {
      icon: Lightbulb,
      title: "Socratic Hints",
      description:
        "Wrong answer? Get a guiding hint instead of the answer. Learn by thinking, not memorizing",
    },
    {
      icon: BarChart3,
      title: "Performance Tracking",
      description:
        "Track your scores, identify weak topics, and get adaptive difficulty recommendations",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary rounded-lg p-1.5">
              <BookOpen className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">Socratic AI Tutor</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => router.push("/quiz?view=performance")}>
            <BarChart3 className="h-4 w-4 mr-1" />
            My Performance
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary rounded-full px-3 py-1 text-sm font-medium mb-4">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Learning
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 mb-4">
            Turn Videos into
            <br />
            <span className="text-primary">Interactive Quizzes</span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Paste any YouTube educational video and get AI-generated conceptual
            questions with Socratic hints to deepen your understanding.
          </p>
        </div>

        {/* Main Input Card */}
        <Card className="max-w-2xl mx-auto mb-16 shadow-lg border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Youtube className="h-5 w-5 text-red-500" />
              Generate Quiz from Video
            </CardTitle>
            <CardDescription>
              Enter a YouTube video URL with captions/subtitles available
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="h-11"
              onKeyDown={(e) => e.key === "Enter" && !loading && handleGenerate()}
            />

            {/* Difficulty Selector */}
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">
                Difficulty Level
              </label>
              <div className="flex gap-2">
                {(["easy", "medium", "hard"] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setDifficulty(level)}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium capitalize transition-all border ${
                      difficulty === level
                        ? level === "easy"
                          ? "bg-green-50 border-green-300 text-green-700"
                          : level === "medium"
                          ? "bg-amber-50 border-amber-300 text-amber-700"
                          : "bg-red-50 border-red-300 text-red-700"
                        : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Explain It Back Toggle */}
            <div
              onClick={() => setExplainItBack((v) => !v)}
              className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3 cursor-pointer transition-all select-none ${
                explainItBack
                  ? "border-violet-400 bg-violet-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div
                className={`mt-0.5 w-10 h-6 rounded-full flex-shrink-0 transition-colors relative ${
                  explainItBack ? "bg-violet-500" : "bg-slate-200"
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${
                    explainItBack ? "left-5" : "left-1"
                  }`}
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <PenLine className={`h-4 w-4 ${explainItBack ? "text-violet-600" : "text-slate-400"}`} />
                  <span className={`text-sm font-semibold ${explainItBack ? "text-violet-700" : "text-slate-600"}`}>
                    Explain It Back Mode
                  </span>
                  {explainItBack && (
                    <span className="text-xs bg-violet-100 text-violet-600 px-2 py-0.5 rounded-full font-medium">
                      ON
                    </span>
                  )}
                </div>
                <p className={`text-xs mt-0.5 ${explainItBack ? "text-violet-600" : "text-slate-400"}`}>
                  For questions you get wrong, you&apos;ll explain the concept back in your own words before seeing your score.
                </p>
              </div>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full h-11"
              size="lg"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Analyzing Video & Generating Questions...
                </>
              ) : (
                <>
                  Generate Questions
                  <ArrowRight className="h-4 w-4 ml-1" />
                </>
              )}
            </Button>

            {loading && (
              <p className="text-xs text-center text-slate-400">
                This may take 15-30 seconds depending on video length
              </p>
            )}
          </CardContent>
        </Card>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="border-slate-200 hover:shadow-md transition-shadow"
            >
              <CardContent className="pt-6">
                <div className="bg-primary/10 rounded-lg p-2.5 w-fit mb-3">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold text-slate-900 mb-1">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-500">{feature.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* How It Works */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            How It Works
          </h2>
          <p className="text-slate-500">Simple 4-step learning process</p>
        </div>
        <div className="grid md:grid-cols-4 gap-4 mb-16">
          {[
            { step: "1", title: "Paste URL", desc: "Enter any YouTube video link" },
            { step: "2", title: "AI Analyzes", desc: "Gemini extracts key concepts" },
            { step: "3", title: "Take Quiz", desc: "Answer 5 conceptual questions" },
            { step: "4", title: "Learn & Grow", desc: "Get hints, explanations & track progress" },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="bg-primary text-primary-foreground rounded-full w-10 h-10 flex items-center justify-center mx-auto mb-3 font-bold text-sm">
                {item.step}
              </div>
              <h3 className="font-semibold text-slate-900 text-sm mb-1">
                {item.title}
              </h3>
              <p className="text-xs text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-slate-50 py-6">
        <div className="max-w-5xl mx-auto px-4 text-center text-sm text-slate-400">
          Socratic AI Tutor - College Mini Project - Powered by Google Gemini
        </div>
      </footer>
    </div>
  );
}
