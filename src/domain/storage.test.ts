import { describe, expect, it } from "vitest";
import { loadDraft, loadSessions, loadSettings, saveSessions, saveSettings } from "./storage";
import { DEFAULT_SETTINGS, type SessionLog } from "./types";

function memory(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe("storage", () => {
  it("round-trips settings and drops corrupt JSON", () => {
    const store = memory();
    saveSettings({ ...DEFAULT_SETTINGS, theme: "contrast", textSize: "extra" }, store);
    expect(loadSettings(store).theme).toBe("contrast");
    store.setItem("intentbloom.settings.v1", "{");
    expect(loadSettings(store)).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps valid sessions and ignores junk rows", () => {
    const store = memory();
    const session: SessionLog = {
      id: "s1",
      startedAt: "2026-04-17T15:00:00.000Z",
      endedAt: "2026-04-17T15:10:00.000Z",
      date: "2026-04-17",
      movementId: "hip-flexion",
      movementName: "Hip flexion",
      plannedMinutes: 8,
      practicedSeconds: 300,
      completed: false,
      sensation: 5,
      fatigue: null,
      spasticity: 1,
      confidence: 6,
      note: "Short",
    };
    saveSessions([session], store);
    store.setItem(
      "intentbloom.sessions.v1",
      JSON.stringify([session, { id: "bad" }, "nope"]),
    );
    expect(loadSessions(store)).toEqual([session]);
  });

  it("pauses a restored draft so closed-tab time is not practiced time", () => {
    const store = memory();
    store.setItem(
      "intentbloom.draft.v1",
      JSON.stringify({
        movementId: "knee-extension",
        movementName: "Knee extension",
        plannedMinutes: 10,
        toneFrequency: 352,
        phases: [
          { id: "settle", title: "Settle", seconds: 60, script: "Breathe." },
          { id: "prime", title: "Prime", seconds: 60, script: "Picture it." },
          { id: "rehearse", title: "Rehearse", seconds: 360, script: "Move." },
          { id: "echo", title: "Echo", seconds: 60, script: "Repeat." },
          { id: "close", title: "Close", seconds: 60, script: "Rest." },
        ],
        startedAtMs: 1_000,
        pausedTotalMs: 0,
        pausedAtMs: null,
        lastSeenMs: 61_000,
        phaseFloor: 0,
        ratings: { sensation: null, fatigue: null, spasticity: null, confidence: null, note: "" },
      }),
    );
    const draft = loadDraft(store, 500_000);
    expect(draft?.pausedAtMs).toBe(500_000);
    expect(draft?.movementName).toBe("Knee extension");
  });
});
