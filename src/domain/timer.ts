import type { Draft } from "./types";

export type TimerView = {
  elapsedMs: number;
  remainingMs: number;
  totalMs: number;
  phaseIndex: number;
  phaseElapsedMs: number;
  phaseRemainingMs: number;
  done: boolean;
};

type Clock = {
  startedAtMs: number;
  pausedTotalMs: number;
  pausedAtMs: number | null;
};

export function totalMs(phases: { seconds: number }[]): number {
  return phases.reduce((sum, phase) => sum + phase.seconds * 1000, 0);
}

export function boundaries(phases: { seconds: number }[]): number[] {
  const edges = [0];
  for (const phase of phases) edges.push(edges[edges.length - 1] + phase.seconds * 1000);
  return edges;
}

export function elapsedMs(clock: Clock, nowMs: number): number {
  const end = clock.pausedAtMs ?? nowMs;
  return Math.max(0, end - clock.startedAtMs - clock.pausedTotalMs);
}

export function pauseClock<T extends Clock>(clock: T, nowMs: number): T {
  if (clock.pausedAtMs !== null) return clock;
  return { ...clock, pausedAtMs: nowMs };
}

export function resumeClock<T extends Clock>(clock: T, nowMs: number): T {
  if (clock.pausedAtMs === null) return clock;
  const pausedFor = Math.max(0, nowMs - clock.pausedAtMs);
  return { ...clock, pausedTotalMs: clock.pausedTotalMs + pausedFor, pausedAtMs: null, lastSeenMs: nowMs } as T;
}

/**
 * The session end time stays fixed. Next can show a later step early;
 * that step then runs until its original end. Time while the page was
 * closed is not counted: the gap after lastSeenMs is treated as paused.
 */
export function settleDraftOnLoad(draft: Draft, nowMs: number): Draft {
  if (draft.pausedAtMs !== null) return draft;
  const last = Number.isFinite(draft.lastSeenMs) ? draft.lastSeenMs : draft.startedAtMs;
  const gap = Math.max(0, nowMs - last);
  return {
    ...draft,
    pausedTotalMs: draft.pausedTotalMs + gap,
    pausedAtMs: nowMs,
    lastSeenMs: nowMs,
  };
}

export function projectTimer(
  draft: Clock & { phaseFloor: number; phases: { seconds: number }[] },
  nowMs: number,
): TimerView {
  const total = totalMs(draft.phases);
  const elapsed = Math.min(total, elapsedMs(draft, nowMs));
  const done = total > 0 && elapsed >= total;
  const edges = boundaries(draft.phases);
  const probe = Math.min(elapsed, Math.max(0, total - 1));
  let scheduled = 0;
  if (elapsed >= total && draft.phases.length > 0) {
    scheduled = draft.phases.length - 1;
  } else {
    for (let index = 0; index < draft.phases.length; index += 1) {
      if (probe >= edges[index] && probe < edges[index + 1]) scheduled = index;
    }
  }
  const phaseIndex = Math.min(
    Math.max(0, draft.phases.length - 1),
    Math.max(draft.phaseFloor, scheduled),
  );
  const phaseStart = edges[phaseIndex] ?? 0;
  const phaseEnd = edges[phaseIndex + 1] ?? total;
  return {
    elapsedMs: elapsed,
    remainingMs: Math.max(0, total - elapsed),
    totalMs: total,
    phaseIndex,
    phaseElapsedMs: Math.max(0, elapsed - phaseStart),
    phaseRemainingMs: Math.max(0, phaseEnd - elapsed),
    done,
  };
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
