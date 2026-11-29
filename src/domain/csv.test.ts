import { describe, expect, it } from "vitest";
import { sessionsToCsv } from "./csv";
import type { SessionLog } from "./types";

function session(overrides: Partial<SessionLog> = {}): SessionLog {
  return {
    id: "1",
    startedAt: "2026-04-17T15:00:00.000Z",
    endedAt: "2026-04-17T15:10:00.000Z",
    date: "2026-04-17",
    movementId: "wrist-extension",
    movementName: "Wrist extension",
    plannedMinutes: 10,
    practicedSeconds: 600,
    completed: true,
    sensation: 6,
    fatigue: 3,
    spasticity: 2,
    confidence: 7,
    note: "Felt steady",
    ...overrides,
  };
}

describe("sessionsToCsv", () => {
  it("starts with a header and keeps an empty log exportable", () => {
    const csv = sessionsToCsv([]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain(
      "date,started_at,ended_at,movement,planned_minutes,practiced_seconds,completed,sensation,fatigue,spasticity,confidence,note",
    );
    expect(csv.trim().split(/\r\n/)).toHaveLength(1);
  });

  it("escapes commas, quotes, newlines, and spreadsheet formulas", () => {
    const csv = sessionsToCsv([
      session({ id: "newer", note: 'He said "warm", then rested' }),
      session({
        id: "older",
        startedAt: "2026-04-16T15:00:00.000Z",
        date: "2026-04-16",
        sensation: null,
        note: "=cmd",
      }),
    ]);
    const lines = csv.replace(/^\uFEFF/, "").trim().split(/\r\n/);
    expect(lines[1].startsWith("2026-04-17")).toBe(true);
    expect(lines[1]).toContain('"He said ""warm"", then rested"');
    expect(lines[2]).toContain("'=cmd");
    expect(lines[2]).not.toContain(",6,");
  });
});
