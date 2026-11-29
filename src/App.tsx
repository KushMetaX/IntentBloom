import { useEffect, useRef, useState } from "react";
import { primeAudio } from "./audio/tones";
import { CheckInScreen } from "./components/CheckInScreen";
import { PracticeScreen } from "./components/PracticeScreen";
import { ProgressScreen } from "./components/ProgressScreen";
import { SessionScreen } from "./components/SessionScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { parseCommand, type Command } from "./domain/commands";
import { cuesFromLevels, type EnergyLevel, type PictureLevel, type StiffnessLevel } from "./domain/cues";
import { sessionsToCsv, downloadTextFile } from "./domain/csv";
import { formatPracticed, localDateISO } from "./domain/dates";
import { computeStreak, formatLoggedMinutes, practiceNote, sessionsInRange, sumPracticedSeconds } from "./domain/metrics";
import { buildProtocol } from "./domain/protocol";
import {
  clearDraft,
  loadDraft,
  loadScreen,
  loadSessions,
  loadSettings,
  saveDraft,
  saveScreen,
  saveSessions,
  saveSettings,
  screenFromHash,
  storageAvailable,
} from "./domain/storage";
import { cycleTheme, resolveTheme, themeLabel } from "./domain/theme";
import { pauseClock, projectTimer, resumeClock } from "./domain/timer";
import {
  EMPTY_RATINGS,
  type Draft,
  type Ratings,
  type Screen,
  type SessionLog,
  type Settings,
} from "./domain/types";
import { canSpeak, speak, startListening, stopSpeaking } from "./speech/speech";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `session-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function initialDraft(): Draft | null {
  return loadDraft();
}

function initialScreen(draft: Draft | null): Screen {
  const hash = window.location.hash;
  const hashed = hash ? screenFromHash(hash) : null;
  const saved = loadScreen();
  const candidate = hashed ?? saved ?? "practice";
  if ((candidate === "session" || candidate === "checkin") && !draft) return "practice";
  return candidate;
}

export function App() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [sessions, setSessions] = useState<SessionLog[]>(() => loadSessions());
  const [draft, setDraft] = useState<Draft | null>(initialDraft);
  const [screen, setScreen] = useState<Screen>(() => initialScreen(draft));
  const [now, setNow] = useState(() => Date.now());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(10);
  const [picture, setPicture] = useState<PictureLevel>("some");
  const [energy, setEnergy] = useState<EnergyLevel>("okay");
  const [stiffness, setStiffness] = useState<StiffnessLevel>("some");
  const [resumeOnReturn, setResumeOnReturn] = useState(false);
  const [notice, setNotice] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [storageOk] = useState(storageAvailable);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusedScreen = useRef<Screen | null>(null);
  const spoken = useRef<string | null>(null);
  const announced = useRef<string | null>(null);
  const latest = useRef({
    screen,
    draft,
    sessions,
    settings,
    selectedId,
    minutes,
    picture,
    energy,
    stiffness,
    resumeOnReturn,
  });
  latest.current = { screen, draft, sessions, settings, selectedId, minutes, picture, energy, stiffness, resumeOnReturn };
  const applyRef = useRef<(command: Command) => void>(() => {});

  const today = localDateISO();
  const view = draft ? projectTimer(draft, now) : null;
  const streak = computeStreak(
    sessions.map((session) => session.date),
    today,
  );
  const streakLabel = streak === 0 ? "No streak yet" : `${streak} day streak`;
  const week = sessionsInRange(sessions, today, 7);
  const running = screen === "session" && draft !== null && draft.pausedAtMs === null;

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (draft) saveDraft(draft);
    else clearDraft();
  }, [draft]);

  useEffect(() => {
    saveScreen(screen);
  }, [screen]);

  useEffect(() => {
    const next =
      screen === "session"
        ? "#/session"
        : screen === "checkin"
          ? "#/checkin"
          : screen === "progress"
            ? "#/progress"
            : screen === "settings"
              ? "#/settings"
              : "#/practice";
    if (window.location.hash !== next) window.history.replaceState(null, "", next);
    const titles: Record<Screen, string> = {
      practice: "Practice",
      session: draft?.movementName ?? "Practice",
      checkin: "Check-in",
      progress: "Progress",
      settings: "Settings",
    };
    document.title = `${titles[screen]} — IntentBloom`;
  }, [screen, draft?.movementName]);

  useEffect(() => {
    const onHash = () => {
      const next = screenFromHash(window.location.hash);
      if ((next === "session" || next === "checkin") && !latest.current.draft) {
        setScreen("practice");
        return;
      }
      setNotice("");
      setScreen(next);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (focusedScreen.current === null || focusedScreen.current === screen) {
      focusedScreen.current = screen;
      return;
    }
    focusedScreen.current = screen;
    headingRef.current?.focus();
  }, [screen]);

  useEffect(() => {
    const apply = () => {
      const prefersDark =
        typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches;
      const resolved = resolveTheme(settings.theme, prefersDark);
      document.documentElement.dataset.theme = resolved;
      document.documentElement.dataset.text = settings.textSize;
      const meta = document.querySelector('meta[name="theme-color"]');
      const color = resolved === "dark" ? "#101c22" : resolved === "contrast" ? "#ffffff" : "#f3efe6";
      meta?.setAttribute("content", color);
    };
    apply();
    if (settings.theme !== "system" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings.theme, settings.textSize]);

  useEffect(() => {
    if (screen === "session") return;
    setDraft((current) => (current ? pauseClock(current, Date.now()) : current));
  }, [screen]);

  useEffect(() => {
    if ((screen === "session" || screen === "checkin") && !draft) setScreen("practice");
  }, [screen, draft]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const nowMs = Date.now();
      setNow(nowMs);
      setDraft((current) => {
        if (!current || current.pausedAtMs !== null) return current;
        if (nowMs - current.lastSeenMs < 2000) return current;
        return { ...current, lastSeenMs: nowMs };
      });
    }, 500);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (screen !== "session" || !draft || draft.pausedAtMs !== null) return;
    const timer = projectTimer(draft, now);
    if (!timer.done) return;
    setResumeOnReturn(false);
    setDraft(pauseClock({ ...draft, lastSeenMs: now }, now));
    stopSpeaking();
    setSpeaking(false);
    setScreen("checkin");
  }, [screen, draft, now]);

  useEffect(() => {
    if (screen !== "session" || !draft || draft.pausedAtMs !== null || !settings.autoRead) return;
    const timer = projectTimer(draft, now);
    const phase = draft.phases[timer.phaseIndex];
    const token = `${draft.startedAtMs}:${timer.phaseIndex}`;
    if (!phase || spoken.current === token) return;
    spoken.current = token;
    setSpeaking(speak(phase.script, () => setSpeaking(false)));
  }, [screen, draft, now, settings.autoRead]);

  useEffect(() => {
    if (draft?.pausedAtMs === null) return;
    stopSpeaking();
    setSpeaking(false);
  }, [draft?.pausedAtMs]);

  useEffect(() => {
    if (screen !== "session" || !draft) return;
    const timer = projectTimer(draft, now);
    const phase = draft.phases[timer.phaseIndex];
    const token = `${draft.startedAtMs}:${timer.phaseIndex}`;
    if (!phase || announced.current === token) return;
    announced.current = token;
    setAnnouncement(`Step ${timer.phaseIndex + 1} of ${draft.phases.length}. ${phase.title}.`);
  }, [screen, draft, now]);

  useEffect(() => {
    if (!settings.voiceCommands) {
      setVoiceStatus("");
      return;
    }
    return startListening(
      (transcript) => applyRef.current(parseCommand(transcript)),
      setVoiceStatus,
    );
  }, [settings.voiceCommands]);

  useEffect(() => {
    if (screen !== "session") return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("button, a, input, textarea, select")) return;
      const current = latest.current.draft;
      if (!current) return;
      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        setDraft(current.pausedAtMs === null ? pauseClock(current, Date.now()) : resumeClock(current, Date.now()));
      } else if (event.key === "n" || event.key === "N" || event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      } else if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        readCurrent();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen]);

  function startPractice() {
    const current = latest.current;
    if (!current.selectedId) {
      setNotice("Choose a movement first.");
      return;
    }
    const protocol = buildProtocol(
      current.selectedId,
      current.minutes,
      cuesFromLevels(current.picture, current.energy, current.stiffness),
    );
    const nowMs = Date.now();
    primeAudio();
    spoken.current = null;
    announced.current = null;
    setNotice("");
    setAnnouncement("");
    setResumeOnReturn(false);
    setDraft({
      movementId: protocol.movementId,
      movementName: protocol.movementName,
      plannedMinutes: protocol.minutes,
      toneFrequency: protocol.toneFrequency,
      phases: protocol.phases,
      startedAtMs: nowMs,
      pausedTotalMs: 0,
      pausedAtMs: null,
      lastSeenMs: nowMs,
      phaseFloor: 0,
      ratings: { ...EMPTY_RATINGS },
    });
    setNow(nowMs);
    setScreen("session");
  }

  function openCheckIn() {
    const current = latest.current.draft;
    if (!current) return;
    const nowMs = Date.now();
    const timer = projectTimer(current, nowMs);
    setResumeOnReturn(current.pausedAtMs === null && !timer.done);
    setDraft(pauseClock({ ...current, lastSeenMs: nowMs }, nowMs));
    stopSpeaking();
    setSpeaking(false);
    setScreen("checkin");
  }

  function returnToTimer() {
    if (latest.current.resumeOnReturn) {
      setDraft((current) => (current ? resumeClock(current, Date.now()) : current));
    }
    setScreen("session");
  }

  function goNext() {
    const current = latest.current.draft;
    if (!current || latest.current.screen !== "session") return;
    const timer = projectTimer(current, Date.now());
    if (timer.phaseIndex >= current.phases.length - 1) {
      openCheckIn();
      return;
    }
    setDraft({ ...current, phaseFloor: timer.phaseIndex + 1, lastSeenMs: Date.now() });
  }

  function readCurrent() {
    const current = latest.current.draft;
    if (!current) return;
    const timer = projectTimer(current, Date.now());
    const phase = current.phases[timer.phaseIndex];
    if (!phase || !canSpeak()) return;
    if (window.speechSynthesis.speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(speak(phase.script, () => setSpeaking(false)));
  }

  function updateRatings(ratings: Ratings) {
    setDraft((current) => (current ? { ...current, ratings } : current));
  }

  function saveSession() {
    const current = latest.current.draft;
    if (!current) return;
    const nowMs = Date.now();
    const timer = projectTimer(current, nowMs);
    const session: SessionLog = {
      id: createId(),
      startedAt: new Date(current.startedAtMs).toISOString(),
      endedAt: new Date(nowMs).toISOString(),
      date: localDateISO(new Date(nowMs)),
      movementId: current.movementId,
      movementName: current.movementName,
      plannedMinutes: current.plannedMinutes,
      practicedSeconds: Math.round(timer.elapsedMs / 1000),
      completed: timer.done,
      sensation: current.ratings.sensation,
      fatigue: current.ratings.fatigue,
      spasticity: current.ratings.spasticity,
      confidence: current.ratings.confidence,
      note: current.ratings.note.trim(),
    };
    const next = [...latest.current.sessions, session];
    setSessions(next);
    saveSessions(next);
    setDraft(null);
    setNotice("Saved on this device.");
    setScreen("progress");
  }

  function exportCsv() {
    const ok = downloadTextFile(
      `intentbloom-sessions-${today}.csv`,
      sessionsToCsv(latest.current.sessions),
      "text/csv;charset=utf-8",
    );
    setNotice(ok ? "CSV download started." : "This browser could not start the download.");
  }

  applyRef.current = (command) => {
    const current = latest.current;
    if (command.type === "theme") {
      setSettings({ ...current.settings, theme: command.theme });
      return;
    }
    if (command.type === "nav") {
      if (current.screen === "session" || current.screen === "checkin") return;
      setNotice("");
      setScreen(command.screen);
      return;
    }
    if (command.type === "movement" && current.screen === "practice") {
      setSelectedId(command.id);
      return;
    }
    if (command.type === "duration" && current.screen === "practice") {
      setMinutes(command.minutes);
      return;
    }
    if (command.type === "start" && current.screen === "practice") {
      startPractice();
      return;
    }
    if (command.type === "pause" && current.screen === "session" && current.draft) {
      setDraft(pauseClock(current.draft, Date.now()));
      return;
    }
    if (command.type === "resume" && current.screen === "session" && current.draft) {
      setDraft(resumeClock(current.draft, Date.now()));
      return;
    }
    if (command.type === "next") {
      goNext();
      return;
    }
    if (command.type === "read") {
      readCurrent();
      return;
    }
    if (command.type === "stop-reading") {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (command.type === "end" && current.screen === "session") {
      openCheckIn();
      return;
    }
    if (command.type === "rating" && current.draft) {
      setDraft({
        ...current.draft,
        ratings: { ...current.draft.ratings, [command.field]: command.value },
      });
    }
  };

  const showTabs = screen === "practice" || screen === "progress" || screen === "settings";

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <div className={showTabs ? "shell has-tabs" : "shell"}>
        <header className="topbar">
          <div className="brand">
            <img src="/logo.png" alt="IntentBloom" />
            <p className="tag">Motor imagery practice</p>
          </div>
          <button
            type="button"
            className="secondary theme-toggle"
            aria-label={`Color mode: ${themeLabel(settings.theme)}. Activate to change.`}
            onClick={() => setSettings({ ...settings, theme: cycleTheme(settings.theme) })}
          >
            {themeLabel(settings.theme)}
          </button>
        </header>
        <main id="main">
          {screen === "practice" ? (
            <PracticeScreen
              headingRef={headingRef}
              selectedId={selectedId}
              minutes={minutes}
              picture={picture}
              energy={energy}
              stiffness={stiffness}
              autoRead={settings.autoRead}
              streakLabel={streak > 0 ? streakLabel : ""}
              notice={notice}
              resumeName={draft ? draft.movementName : null}
              onSelect={setSelectedId}
              onMinutes={setMinutes}
              onPicture={setPicture}
              onEnergy={setEnergy}
              onStiffness={setStiffness}
              onAutoRead={(autoRead) => setSettings({ ...settings, autoRead })}
              onStart={startPractice}
              onResume={() => {
                setDraft((current) => (current ? resumeClock(current, Date.now()) : current));
                setScreen("session");
              }}
              onDiscard={() => {
                setDraft(null);
                setNotice("Unfinished practice discarded.");
              }}
            />
          ) : null}
          {screen === "session" && draft && view ? (
            <SessionScreen
              headingRef={headingRef}
              draft={draft}
              view={view}
              autoRead={settings.autoRead}
              speaking={speaking}
              announcement={announcement}
              onAutoRead={(autoRead) => setSettings({ ...settings, autoRead })}
              onPause={() => setDraft(pauseClock(draft, Date.now()))}
              onResume={() => setDraft(resumeClock(draft, Date.now()))}
              onNext={goNext}
              onRead={readCurrent}
              onCheckIn={openCheckIn}
            />
          ) : null}
          {screen === "checkin" && draft && view ? (
            <CheckInScreen
              headingRef={headingRef}
              movementName={draft.movementName}
              practicedLabel={formatPracticed(Math.round(view.elapsedMs / 1000))}
              canReturn={!view.done}
              ratings={draft.ratings}
              onChange={updateRatings}
              onSave={saveSession}
              onReturn={returnToTimer}
            />
          ) : null}
          {screen === "progress" ? (
            <ProgressScreen
              headingRef={headingRef}
              sessions={sessions}
              streakLabel={streakLabel}
              weekSessions={week.length}
              weekMinutes={formatLoggedMinutes(sumPracticedSeconds(week))}
              note={practiceNote(sessions, today)}
              notice={notice}
              onExport={exportCsv}
            />
          ) : null}
          {screen === "settings" ? (
            <SettingsScreen
              headingRef={headingRef}
              settings={settings}
              voiceStatus={voiceStatus}
              storageOk={storageOk}
              sessionCount={sessions.length}
              notice={notice}
              onChange={setSettings}
              onDelete={() => {
                setSessions([]);
                saveSessions([]);
                setDraft(null);
                setNotice("Logs deleted from this browser.");
              }}
            />
          ) : null}
        </main>
        {showTabs ? (
          <nav className="tabbar" aria-label="Primary">
            <a href="#/practice" aria-current={screen === "practice" ? "page" : undefined}>
              Practice
            </a>
            <a href="#/progress" aria-current={screen === "progress" ? "page" : undefined}>
              Progress
            </a>
            <a href="#/settings" aria-current={screen === "settings" ? "page" : undefined}>
              Settings
            </a>
          </nav>
        ) : null}
      </div>
    </>
  );
}
