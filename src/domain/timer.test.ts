import { describe, expect, it } from "vitest";
import type { Draft } from "./types";
import { elapsedMs, formatClock, pauseClock, projectTimer, resumeClock, settleDraftOnLoad } from "./timer";

const phases = [{ seconds: 60 }, { seconds: 90 }, { seconds: 300 }, { seconds: 60 }, { seconds: 90 }];

function draft(overrides: Partial<Draft> = {}): Draft {
  return {
    movementId: "wrist-extension",
    movementName: "Wrist extension",
    plannedMinutes: 10,
    toneFrequency: 432,
    phases: phases.map((phase, index) => ({
      id: (["settle", "prime", "rehearse", "echo", "close"] as const)[index],
      title: "Step",
      seconds: phase.seconds,
      script: "Script",
    })),
    startedAtMs: 0,
    pausedTotalMs: 0,
    pausedAtMs: null,
    lastSeenMs: 0,
    phaseFloor: 0,
    ratings: { sensation: null, fatigue: null, spasticity: null, confidence: null, note: "" },
    ...overrides,
  };
}

describe("pause and resume", () => {
  it("freezes elapsed time while paused", () => {
    const paused = pauseClock({ startedAtMs: 1000, pausedTotalMs: 0, pausedAtMs: null }, 4000);
    expect(elapsedMs(paused, 9000)).toBe(3000);
    const resumed = resumeClock(paused, 9000);
    expect(elapsedMs(resumed, 10000)).toBe(4000);
  });
});

describe("projectTimer", () => {
  it("keeps the session end fixed when the next step is opened early", () => {
    const early = projectTimer(draft({ phaseFloor: 1 }), 20_000);
    expect(early.phaseIndex).toBe(1);
    expect(early.phaseRemainingMs).toBe(130_000);
    expect(early.remainingMs).toBe(580_000);
    expect(early.done).toBe(false);
  });

  it("follows the schedule when the user has not skipped ahead", () => {
    const view = projectTimer(draft(), 200_000);
    expect(view.phaseIndex).toBe(2);
    expect(view.phaseRemainingMs).toBe(250_000);
    expect(view.remainingMs).toBe(400_000);
  });

  it("marks the session done at the planned end", () => {
    const view = projectTimer(draft(), 600_000);
    expect(view.done).toBe(true);
    expect(view.remainingMs).toBe(0);
    expect(view.phaseIndex).toBe(4);
    expect(formatClock(view.remainingMs)).toBe("0:00");
  });
});

describe("settleDraftOnLoad", () => {
  it("does not count time after the page was last open", () => {
    const settled = settleDraftOnLoad(draft({ lastSeenMs: 60_000 }), 600_000);
    expect(settled.pausedAtMs).toBe(600_000);
    expect(elapsedMs(settled, 600_000)).toBe(60_000);
  });
});

describe("formatClock", () => {
  it("rounds up to the next second so the start still reads the full length", () => {
    expect(formatClock(600_000)).toBe("10:00");
    expect(formatClock(1)).toBe("0:01");
  });
});
