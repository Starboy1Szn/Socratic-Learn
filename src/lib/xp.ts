// ─── XP & Level System ────────────────────────────────────────────────────────

export const LEVELS = [
  { level: 1,  title: "Curious Learner",   minXP: 0    },
  { level: 2,  title: "Knowledge Seeker",  minXP: 100  },
  { level: 3,  title: "Quick Thinker",     minXP: 250  },
  { level: 4,  title: "Concept Builder",   minXP: 500  },
  { level: 5,  title: "Deep Understander", minXP: 900  },
  { level: 6,  title: "Critical Analyst",  minXP: 1400 },
  { level: 7,  title: "Sharp Mind",        minXP: 2000 },
  { level: 8,  title: "Insight Master",    minXP: 2800 },
  { level: 9,  title: "Socratic Scholar",  minXP: 3800 },
  { level: 10, title: "Knowledge Legend",  minXP: 5000 },
];

export function getLevelInfo(xp: number) {
  let current = LEVELS[0];
  let next = LEVELS[1];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].minXP) {
      current = LEVELS[i];
      next = LEVELS[i + 1] ?? null;
      break;
    }
  }
  const xpIntoLevel = xp - current.minXP;
  const xpForNextLevel = next ? next.minXP - current.minXP : null;
  const progressPct = xpForNextLevel ? Math.min(100, Math.round((xpIntoLevel / xpForNextLevel) * 100)) : 100;
  return { current, next, xpIntoLevel, xpForNextLevel, progressPct };
}

// XP awarded per quiz based on score and difficulty
export function calculateXP(
  score: number,
  total: number,
  difficulty: string,
  streak: number,
  hintsUsed: number
): { base: number; bonus: number; total: number; breakdown: string[] } {
  const pct = score / total;
  const diffMultiplier = difficulty === "hard" ? 1.5 : difficulty === "easy" ? 0.8 : 1;

  // Base XP: 10 per correct answer, scaled by difficulty
  const base = Math.round(score * 10 * diffMultiplier);

  const breakdown: string[] = [`+${base} base XP (${score}/${total} correct)`];
  let bonus = 0;

  // Perfect score bonus
  if (pct === 1) {
    const perfectBonus = Math.round(20 * diffMultiplier);
    bonus += perfectBonus;
    breakdown.push(`+${perfectBonus} perfect score bonus`);
  }

  // Streak bonus (every 3 days)
  if (streak > 0 && streak % 3 === 0) {
    const streakBonus = Math.min(30, streak * 3);
    bonus += streakBonus;
    breakdown.push(`+${streakBonus} streak bonus (${streak} day streak!)`);
  } else if (streak >= 2) {
    const streakBonus = 5;
    bonus += streakBonus;
    breakdown.push(`+${streakBonus} streak bonus`);
  }

  // No hints bonus
  if (hintsUsed === 0 && score > 0) {
    bonus += 10;
    breakdown.push(`+10 no hints used`);
  }

  // High score bonus (>=80%)
  if (pct >= 0.8 && pct < 1) {
    bonus += 10;
    breakdown.push(`+10 high score bonus`);
  }

  return { base, bonus, total: base + bonus, breakdown };
}
