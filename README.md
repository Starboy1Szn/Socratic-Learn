# Retribution: Socratic AI Tutor

A full-stack web app that turns any YouTube video into an interactive learning session. It extracts the video transcript and uses Google Gemini to generate quizzes, Socratic hints, and graded explanations.


## Features

- **Transcript-based quizzes:** paste a YouTube link and get quiz questions generated from the video content
- **Socratic hints:** hints guide you toward the answer without revealing it
- **Explain It Back mode:** write an explanation in your own words and the AI grades it
- **Timestamp links:** jump back to the exact part of the video related to each question
- **Gamification:** XP, levels, and daily streaks to keep you motivated
- **Performance dashboard:** track your progress and results over time

## Tech Stack

| Area | Technology |
|------|------------|
| Framework | Next.js 15 (App Router), React 19 |
| Styling | Tailwind CSS, shadcn/ui, Framer Motion |
| AI | Google Gemini 2.5 Flash-Lite |
| Database | Drizzle ORM with SQLite / Turso |
| Transcripts | youtube-transcript-plus |

## Getting Started

### Prerequisites

- Node.js 18 or later
- A Google Gemini API key

### Installation

```bash
git clone https://github.com/Starboy1Szn/Retribution.git
cd Retribution
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```
GEMINI_API_KEY=your_api_key_here
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How It Works

1. The app fetches the transcript of the YouTube video you provide.
2. The transcript is sent to Gemini with prompts that generate questions, hints, and grading.
3. Hints are generated without access to the answer, so they guide rather than reveal.
4. Your results update your XP, level, streak, and dashboard stats in the database.


## Roadmap

- Deploy to Vercel with Turso
- Support more video sources

## Author

Harry, B.Tech CSBS, SRM Institute of Science and Technology
