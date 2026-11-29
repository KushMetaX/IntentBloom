import { useState, type Ref } from "react";
import { STUDIES } from "../domain/studies";
import type { Settings, TextSize, ThemeChoice } from "../domain/types";

type SettingsScreenProps = {
  headingRef: Ref<HTMLHeadingElement>;
  settings: Settings;
  voiceStatus: string;
  storageOk: boolean;
  sessionCount: number;
  notice: string;
  onChange: (settings: Settings) => void;
  onDelete: () => void;
};

const THEMES: { id: ThemeChoice; label: string; detail: string }[] = [
  { id: "system", label: "Match device", detail: "Follows light or dark on this device." },
  { id: "light", label: "Light", detail: "Warm paper background." },
  { id: "dark", label: "Dark", detail: "Dim background, light text." },
  { id: "contrast", label: "High contrast", detail: "Black and white with strong borders." },
];

const SIZES: { id: TextSize; label: string }[] = [
  { id: "standard", label: "Standard" },
  { id: "large", label: "Large" },
  { id: "extra", label: "Extra large" },
];

export function SettingsScreen({
  headingRef,
  settings,
  voiceStatus,
  storageOk,
  sessionCount,
  notice,
  onChange,
  onDelete,
}: SettingsScreenProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <h1 tabIndex={-1} ref={headingRef}>
        Settings
      </h1>
      <p className="lede">Display, read-aloud, and the log stored in this browser.</p>
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}
      {!storageOk ? (
        <p className="notice" role="status">
          This browser is blocking storage. You can still practice, but the log will disappear when you close the tab.
        </p>
      ) : null}
      <fieldset>
        <legend>Color</legend>
        <div className="choice-stack">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              className="choice"
              aria-pressed={settings.theme === theme.id}
              aria-label={theme.label}
              onClick={() => onChange({ ...settings, theme: theme.id })}
            >
              <span className="choice-title">{theme.label}</span>
              <span className="choice-copy">{theme.detail}</span>
              {settings.theme === theme.id ? <span className="choice-state">Selected</span> : null}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Text size</legend>
        <div className="duration-row">
          {SIZES.map((size) => (
            <button
              key={size.id}
              type="button"
              className="choice duration"
              aria-pressed={settings.textSize === size.id}
              onClick={() => onChange({ ...settings, textSize: size.id })}
            >
              {size.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Sound and voice</legend>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.autoRead}
            onChange={(event) => onChange({ ...settings, autoRead: event.target.checked })}
          />
          Read each step aloud
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.voiceCommands}
            onChange={(event) => onChange({ ...settings, voiceCommands: event.target.checked })}
          />
          Voice commands
        </label>
        <p className="hint">
          Read-aloud uses this device&apos;s voice. Voice commands use the browser&apos;s speech recognition, which on some
          browsers sends audio to that browser&apos;s service. Leave voice commands off if you want every word to stay on
          this device. The timer works either way.
        </p>
        {settings.voiceCommands && voiceStatus ? (
          <p className="notice" role="status">
            {voiceStatus}
          </p>
        ) : null}
        <p className="hint">
          Try: wrist extension, 10 minutes, start, pause, next, read aloud, check in, dark, high contrast, progress.
        </p>
      </fieldset>
      <section className="banner">
        <h2>On this device</h2>
        <p>
          {sessionCount} saved {sessionCount === 1 ? "session" : "sessions"}. Nothing is uploaded. Clearing this browser&apos;s
          data for the site deletes the log.
        </p>
        {confirming ? (
          <>
            <p>This removes every saved session from this browser. Export a CSV from Progress first if you want a copy.</p>
            <div className="row">
              <button
                type="button"
                className="danger"
                onClick={() => {
                  onDelete();
                  setConfirming(false);
                }}
              >
                Delete logs
              </button>
              <button type="button" className="secondary" onClick={() => setConfirming(false)}>
                Keep logs
              </button>
            </div>
          </>
        ) : (
          <button type="button" className="secondary" onClick={() => setConfirming(true)}>
            Delete logs on this device
          </button>
        )}
      </section>
      <section>
        <h2>About IntentBloom</h2>
        <p>
          IntentBloom is a guided motor-imagery timer for people practicing after spinal cord injury, and for the
          caregivers practicing with them. It replaced an earlier local Streamlit prototype. The session is 5 to 15
          minutes. You imagine one movement, then log sensation, fatigue, stiffness, confidence, and a note.
        </p>
        <p>It does not diagnose, predict recovery, or replace rehabilitation care.</p>
        <details>
          <summary>Studies behind this practice</summary>
          <ul className="study-list">
            {STUDIES.map((study) => (
              <li key={study.href}>
                <a href={study.href} target="_blank" rel="noreferrer">
                  {study.citation}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}
