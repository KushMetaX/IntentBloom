import { clampMinutes, clampScore } from "./protocol";
import { MOVEMENTS } from "./movements";

export type Command =
  | { type: "pause" }
  | { type: "resume" }
  | { type: "next" }
  | { type: "read" }
  | { type: "stop-reading" }
  | { type: "start" }
  | { type: "end" }
  | { type: "nav"; screen: "practice" | "progress" | "settings" }
  | { type: "theme"; theme: "light" | "dark" | "contrast" }
  | { type: "movement"; id: string }
  | { type: "duration"; minutes: number }
  | { type: "rating"; field: "sensation" | "fatigue" | "spasticity" | "confidence"; value: number }
  | { type: "none" };

export function normalizeTranscript(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasPhrase(text: string, phrase: string): boolean {
  const pattern = phrase
    .trim()
    .toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  return new RegExp(`(?:^|\\s)${pattern}(?:\\s|$)`).test(text);
}

const RATING_PATTERNS: { field: "sensation" | "fatigue" | "spasticity" | "confidence"; pattern: RegExp }[] = [
  { field: "sensation", pattern: /\b(?:sensation|tingle|tingling|vividness|vivid)\b[^0-9]{0,16}(\d{1,2})\b/ },
  { field: "fatigue", pattern: /\b(?:fatigue|tiredness|tired)\b[^0-9]{0,16}(\d{1,2})\b/ },
  { field: "spasticity", pattern: /\b(?:spasticity|stiffness|stiff)\b[^0-9]{0,16}(\d{1,2})\b/ },
  { field: "confidence", pattern: /\bconfidence\b[^0-9]{0,16}(\d{1,2})\b/ },
];

export function parseCommand(transcript: string): Command {
  const text = normalizeTranscript(transcript);
  if (!text) return { type: "none" };

  if (hasPhrase(text, "stop reading") || hasPhrase(text, "stop speaking")) return { type: "stop-reading" };
  if (hasPhrase(text, "read protocol") || hasPhrase(text, "read aloud") || hasPhrase(text, "read this") || hasPhrase(text, "read step")) {
    return { type: "read" };
  }
  if (hasPhrase(text, "pause") || hasPhrase(text, "hold on")) return { type: "pause" };
  if (hasPhrase(text, "resume") || hasPhrase(text, "continue")) return { type: "resume" };
  if (hasPhrase(text, "next")) return { type: "next" };
  if (
    hasPhrase(text, "end session") ||
    hasPhrase(text, "check in") ||
    hasPhrase(text, "im done") ||
    hasPhrase(text, "finish")
  ) {
    return { type: "end" };
  }
  if (hasPhrase(text, "high contrast") || hasPhrase(text, "contrast")) return { type: "theme", theme: "contrast" };
  if (hasPhrase(text, "dark mode") || hasPhrase(text, "dark")) return { type: "theme", theme: "dark" };
  if (hasPhrase(text, "light mode") || hasPhrase(text, "light")) return { type: "theme", theme: "light" };
  if (hasPhrase(text, "settings")) return { type: "nav", screen: "settings" };
  if (
    hasPhrase(text, "progress") ||
    hasPhrase(text, "history") ||
    hasPhrase(text, "dashboard") ||
    hasPhrase(text, "twin")
  ) {
    return { type: "nav", screen: "progress" };
  }
  if (hasPhrase(text, "practice") || hasPhrase(text, "home")) return { type: "nav", screen: "practice" };

  for (const rating of RATING_PATTERNS) {
    const match = text.match(rating.pattern);
    if (match) return { type: "rating", field: rating.field, value: clampScore(Number(match[1]), 0) };
  }

  const duration = text.match(/\b(\d{1,2})\s*(?:minute|minutes|min)\b/);
  if (duration) return { type: "duration", minutes: clampMinutes(Number(duration[1])) };

  const aliases = MOVEMENTS.flatMap((movement) =>
    [movement.name, ...movement.aliases].map((alias) => ({ id: movement.id, alias: alias.toLowerCase() })),
  ).sort((a, b) => b.alias.length - a.alias.length);
  for (const alias of aliases) {
    if (hasPhrase(text, alias.alias)) return { type: "movement", id: alias.id };
  }

  if (hasPhrase(text, "start session") || hasPhrase(text, "start")) return { type: "start" };
  return { type: "none" };
}
