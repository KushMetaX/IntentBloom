import { settleDraftOnLoad } from "./timer";
import {
  DEFAULT_SETTINGS,
  DRAFT_KEY,
  EMPTY_RATINGS,
  SCREEN_KEY,
  SESSIONS_KEY,
  SETTINGS_KEY,
  type Draft,
  type Phase,
  type Ratings,
  type Screen,
  type SessionLog,
  type Settings,
  type TextSize,
  type ThemeChoice,
} from "./types";

const PHASE_IDS = new Set(["settle", "prime", "rehearse", "echo", "close"]);
const THEMES = new Set<ThemeChoice>(["system", "light", "dark", "contrast"]);
const TEXT_SIZES = new Set<TextSize>(["standard", "large", "extra"]);
const SCREENS = new Set<Screen>(["practice", "session", "checkin", "progress", "settings"]);

function browserStorage(kind: "local" | "session"): Storage | null {
  try {
    const storage = kind === "local" ? window.localStorage : window.sessionStorage;
    const probe = "__intentbloom_probe__";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export function storageAvailable(): boolean {
  return browserStorage("local") !== null;
}

function readJson(storage: Storage, key: string): unknown {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function score(value: unknown, fallback: number | null): number | null {
  if (value === null || value === undefined || value === "") return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 10) return fallback;
  return number;
}

function isSession(value: unknown): value is SessionLog {
  if (!value || typeof value !== "object") return false;
  const record = value as SessionLog;
  return (
    typeof record.id === "string" &&
    typeof record.startedAt === "string" &&
    typeof record.endedAt === "string" &&
    typeof record.date === "string" &&
    typeof record.movementId === "string" &&
    typeof record.movementName === "string" &&
    Number.isFinite(record.plannedMinutes) &&
    Number.isFinite(record.practicedSeconds) &&
    typeof record.completed === "boolean" &&
    typeof record.note === "string"
  );
}

export function loadSettings(storage: Storage | null = browserStorage("local")): Settings {
  if (!storage) return { ...DEFAULT_SETTINGS };
  const parsed = readJson(storage, SETTINGS_KEY);
  if (!parsed || typeof parsed !== "object") return { ...DEFAULT_SETTINGS };
  const record = parsed as Partial<Settings>;
  return {
    theme: record.theme && THEMES.has(record.theme) ? record.theme : DEFAULT_SETTINGS.theme,
    textSize: record.textSize && TEXT_SIZES.has(record.textSize) ? record.textSize : DEFAULT_SETTINGS.textSize,
    autoRead: typeof record.autoRead === "boolean" ? record.autoRead : DEFAULT_SETTINGS.autoRead,
    voiceCommands:
      typeof record.voiceCommands === "boolean" ? record.voiceCommands : DEFAULT_SETTINGS.voiceCommands,
  };
}

export function saveSettings(settings: Settings, storage: Storage | null = browserStorage("local")): void {
  storage?.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadSessions(storage: Storage | null = browserStorage("local")): SessionLog[] {
  if (!storage) return [];
  const parsed = readJson(storage, SESSIONS_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isSession).map((session) => ({
    ...session,
    sensation: score(session.sensation, null),
    fatigue: score(session.fatigue, null),
    spasticity: score(session.spasticity, null),
    confidence: score(session.confidence, null),
    note: session.note,
  }));
}

export function saveSessions(sessions: SessionLog[], storage: Storage | null = browserStorage("local")): void {
  storage?.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

function isPhase(value: unknown): value is Phase {
  if (!value || typeof value !== "object") return false;
  const phase = value as Phase;
  return PHASE_IDS.has(phase.id) && typeof phase.title === "string" && Number.isFinite(phase.seconds) && phase.seconds > 0 && typeof phase.script === "string";
}

function ratingsFrom(value: unknown): Ratings {
  if (!value || typeof value !== "object") return { ...EMPTY_RATINGS };
  const record = value as Ratings;
  return {
    sensation: score(record.sensation, null),
    fatigue: score(record.fatigue, null),
    spasticity: score(record.spasticity, null),
    confidence: score(record.confidence, null),
    note: typeof record.note === "string" ? record.note : "",
  };
}

export function loadDraft(storage: Storage | null = browserStorage("session"), nowMs = Date.now()): Draft | null {
  if (!storage) return null;
  const parsed = readJson(storage, DRAFT_KEY);
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Draft;
  if (!Array.isArray(record.phases) || !record.phases.every(isPhase)) return null;
  if (typeof record.movementId !== "string" || typeof record.movementName !== "string") return null;
  if (!Number.isFinite(record.startedAtMs) || !Number.isFinite(record.pausedTotalMs)) return null;
  const draft: Draft = {
    movementId: record.movementId,
    movementName: record.movementName,
    plannedMinutes: Number.isFinite(record.plannedMinutes) ? record.plannedMinutes : 10,
    toneFrequency: Number.isFinite(record.toneFrequency) ? record.toneFrequency : 432,
    phases: record.phases,
    startedAtMs: record.startedAtMs,
    pausedTotalMs: Math.max(0, record.pausedTotalMs),
    pausedAtMs: typeof record.pausedAtMs === "number" ? record.pausedAtMs : null,
    lastSeenMs: typeof record.lastSeenMs === "number" ? record.lastSeenMs : record.startedAtMs,
    phaseFloor: Number.isInteger(record.phaseFloor) ? record.phaseFloor : 0,
    ratings: ratingsFrom(record.ratings),
  };
  return settleDraftOnLoad(draft, nowMs);
}

export function saveDraft(draft: Draft, storage: Storage | null = browserStorage("session")): void {
  storage?.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function clearDraft(storage: Storage | null = browserStorage("session")): void {
  storage?.removeItem(DRAFT_KEY);
}

export function loadScreen(storage: Storage | null = browserStorage("session")): Screen | null {
  if (!storage) return null;
  const value = storage.getItem(SCREEN_KEY);
  if (value && SCREENS.has(value as Screen)) return value as Screen;
  return null;
}

export function saveScreen(screen: Screen, storage: Storage | null = browserStorage("session")): void {
  storage?.setItem(SCREEN_KEY, screen);
}

export function screenFromHash(hash: string): Screen {
  const path = hash.replace(/^#/, "");
  if (path === "/session") return "session";
  if (path === "/checkin") return "checkin";
  if (path === "/progress") return "progress";
  if (path === "/settings") return "settings";
  return "practice";
}
