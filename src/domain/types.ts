export type ThemeChoice = "system" | "light" | "dark" | "contrast";
export type ResolvedTheme = "light" | "dark" | "contrast";
export type TextSize = "standard" | "large" | "extra";
export type Screen = "practice" | "session" | "checkin" | "progress" | "settings";

export type Settings = {
  theme: ThemeChoice;
  textSize: TextSize;
  autoRead: boolean;
  voiceCommands: boolean;
};

export type ScriptCues = {
  sensation: number;
  fatigue: number;
  spasticity: number;
  confidence: number;
};

export type Ratings = {
  sensation: number | null;
  fatigue: number | null;
  spasticity: number | null;
  confidence: number | null;
  note: string;
};

export type PhaseId = "settle" | "prime" | "rehearse" | "echo" | "close";

export type Phase = {
  id: PhaseId;
  title: string;
  seconds: number;
  script: string;
};

export type Protocol = {
  movementId: string;
  movementName: string;
  minutes: number;
  toneFrequency: number;
  phases: Phase[];
  fullScript: string;
};

export type SessionLog = {
  id: string;
  startedAt: string;
  endedAt: string;
  date: string;
  movementId: string;
  movementName: string;
  plannedMinutes: number;
  practicedSeconds: number;
  completed: boolean;
  sensation: number | null;
  fatigue: number | null;
  spasticity: number | null;
  confidence: number | null;
  note: string;
};

export type Draft = {
  movementId: string;
  movementName: string;
  plannedMinutes: number;
  toneFrequency: number;
  phases: Phase[];
  startedAtMs: number;
  pausedTotalMs: number;
  pausedAtMs: number | null;
  lastSeenMs: number;
  /** When the user taps Next, show this step even if the clock has not reached it yet. */
  phaseFloor: number;
  ratings: Ratings;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  textSize: "standard",
  autoRead: false,
  voiceCommands: false,
};

export const EMPTY_RATINGS: Ratings = {
  sensation: null,
  fatigue: null,
  spasticity: null,
  confidence: null,
  note: "",
};

export const DEFAULT_CUES: ScriptCues = {
  sensation: 5,
  fatigue: 4,
  spasticity: 4,
  confidence: 5,
};

export const SETTINGS_KEY = "intentbloom.settings.v1";
export const SESSIONS_KEY = "intentbloom.sessions.v1";
export const DRAFT_KEY = "intentbloom.draft.v1";
export const SCREEN_KEY = "intentbloom.screen.v1";
