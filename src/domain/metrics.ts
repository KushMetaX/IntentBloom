import { addDays } from "./dates";
import type { SessionLog } from "./types";

export function computeStreak(dates: string[], today: string): number {
  const unique = new Set(dates);
  let cursor = today;
  if (!unique.has(cursor)) {
    cursor = addDays(today, -1);
    if (!unique.has(cursor)) return 0;
  }
  let streak = 0;
  while (unique.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function sessionsInRange<T extends { date: string }>(sessions: T[], today: string, days: number): T[] {
  const start = addDays(today, -(days - 1));
  return sessions.filter((session) => session.date >= start && session.date <= today);
}

export function sumPracticedSeconds(sessions: { practicedSeconds: number }[]): number {
  return sessions.reduce((sum, session) => sum + Math.max(0, session.practicedSeconds), 0);
}

export function formatLoggedMinutes(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe === 0) return "0 min";
  if (safe < 60) return "< 1 min";
  return `${Math.round(safe / 60)} min`;
}

export type TrendPoint = {
  id: string;
  date: string;
  value: number;
};

export function trendSeries(
  sessions: SessionLog[],
  key: "sensation" | "fatigue" | "spasticity" | "confidence",
  limit = 14,
): TrendPoint[] {
  return [...sessions]
    .filter((session) => typeof session[key] === "number")
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .slice(-limit)
    .map((session) => ({ id: session.id, date: session.date, value: session[key] as number }));
}

export function practiceNote(sessions: SessionLog[], today: string): string {
  if (sessions.length === 0) {
    return "A short session counts. Pick one movement and start when you are ready.";
  }
  const streak = computeStreak(
    sessions.map((session) => session.date),
    today,
  );
  const latest = [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  if (latest.fatigue !== null && latest.fatigue >= 8) {
    return "Last time you logged high fatigue. A shorter practice is still a full practice.";
  }
  if (streak >= 2) return `You have practiced ${streak} days in a row.`;
  return "This chart is only your own ratings. It is a personal log, not a medical score.";
}

export function ratingSummary(session: SessionLog): string {
  const parts: string[] = [];
  if (session.sensation !== null) parts.push(`Sensation ${session.sensation}`);
  if (session.fatigue !== null) parts.push(`Fatigue ${session.fatigue}`);
  if (session.spasticity !== null) parts.push(`Stiffness ${session.spasticity}`);
  if (session.confidence !== null) parts.push(`Confidence ${session.confidence}`);
  if (session.note.trim()) parts.push(session.note.trim());
  return parts.length > 0 ? parts.join(" · ") : "No ratings";
}
