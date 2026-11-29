import type { SessionLog } from "./types";

export const CSV_HEADERS = [
  "date",
  "started_at",
  "ended_at",
  "movement",
  "planned_minutes",
  "practiced_seconds",
  "completed",
  "sensation",
  "fatigue",
  "spasticity",
  "confidence",
  "note",
] as const;

function csvCell(value: string | number | boolean | null): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function sessionsToCsv(sessions: SessionLog[]): string {
  const sorted = [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const lines = [CSV_HEADERS.join(",")];
  for (const session of sorted) {
    lines.push(
      [
        csvCell(session.date),
        csvCell(session.startedAt),
        csvCell(session.endedAt),
        csvCell(session.movementName),
        csvCell(session.plannedMinutes),
        csvCell(session.practicedSeconds),
        csvCell(session.completed),
        csvCell(session.sensation),
        csvCell(session.fatigue),
        csvCell(session.spasticity),
        csvCell(session.confidence),
        csvCell(session.note),
      ].join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

export function downloadTextFile(filename: string, contents: string, mime: string): boolean {
  try {
    if (typeof URL.createObjectURL !== "function") return false;
    const blob = new Blob([contents], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}
