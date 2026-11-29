import { describe, expect, it } from "vitest";
import { addDays } from "./dates";
import { computeStreak, formatLoggedMinutes, practiceNote, sessionsInRange, trendSeries } from "./metrics";
import type { SessionLog } from "./types";

function session(date: string, overrides: Partial<SessionLog> = {}): SessionLog {
  return {
    id: date,
    startedAt: `${date}T15:00:00.000Z`,
    endedAt: `${date}T15:10:00.000Z`,
    date,
    movementId: "wrist-extension",
    movementName: "Wrist extension",
    plannedMinutes: 10,
    practicedSeconds: 600,
    completed: true,
    sensation: 6,
    fatigue: 3,
    spasticity: 2,
    confidence: 7,
    note: "",
    ...overrides,
  };
}

describe("computeStreak", () => {
  const today = "2026-04-17";

  it("counts consecutive days ending today", () => {
    expect(computeStreak(["2026-04-15", "2026-04-16", "2026-04-17"], today)).toBe(3);
  });

  it("keeps a streak alive through yesterday", () => {
    expect(computeStreak(["2026-04-15", "2026-04-16"], today)).toBe(2);
  });

  it("breaks when yesterday and today are both missing", () => {
    expect(computeStreak(["2026-04-15"], today)).toBe(0);
  });

  it("does not cross a gap", () => {
    expect(computeStreak(["2026-04-15", "2026-04-17"], today)).toBe(1);
  });
});

describe("dates", () => {
  it("crosses month boundaries", () => {
    expect(addDays("2026-04-01", -1)).toBe("2026-03-31");
  });
});

describe("trends", () => {
  it("keeps the latest rated sessions and skips blanks", () => {
    const sessions = [
      session("2026-04-15", { id: "a", sensation: null }),
      session("2026-04-16", { id: "b", sensation: 4 }),
      session("2026-04-17", { id: "c", sensation: 8 }),
    ];
    expect(trendSeries(sessions, "sensation").map((point) => point.value)).toEqual([4, 8]);
    expect(sessionsInRange(sessions, "2026-04-17", 2)).toHaveLength(2);
  });

  it("does not round a short practice down to zero minutes", () => {
    expect(formatLoggedMinutes(0)).toBe("0 min");
    expect(formatLoggedMinutes(12)).toBe("< 1 min");
    expect(formatLoggedMinutes(90)).toBe("2 min");
  });

  it("suggests a shorter practice after a very tired session", () => {
    const note = practiceNote([session("2026-04-17", { fatigue: 9 })], "2026-04-17");
    expect(note).toContain("shorter practice");
  });
});
