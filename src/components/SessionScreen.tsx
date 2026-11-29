import { useState, type Ref } from "react";
import { playEchoTones, primeAudio } from "../audio/tones";
import type { Draft } from "../domain/types";
import { formatClock, type TimerView } from "../domain/timer";
import { canSpeak } from "../speech/speech";

type SessionScreenProps = {
  headingRef: Ref<HTMLHeadingElement>;
  draft: Draft;
  view: TimerView;
  autoRead: boolean;
  speaking: boolean;
  announcement: string;
  onAutoRead: (value: boolean) => void;
  onPause: () => void;
  onResume: () => void;
  onNext: () => void;
  onRead: () => void;
  onCheckIn: () => void;
};

export function SessionScreen({
  headingRef,
  draft,
  view,
  autoRead,
  speaking,
  announcement,
  onAutoRead,
  onPause,
  onResume,
  onNext,
  onRead,
  onCheckIn,
}: SessionScreenProps) {
  const phase = draft.phases[view.phaseIndex];
  const paused = draft.pausedAtMs !== null;
  const progress = view.totalMs === 0 ? 0 : Math.min(100, (view.elapsedMs / view.totalMs) * 100);
  const [toneMessage, setToneMessage] = useState("");
  const [readMessage, setReadMessage] = useState("");

  return (
    <>
      <p className="step-kicker">
        Step {view.phaseIndex + 1} of {draft.phases.length}
        {paused ? " · Paused" : ""}
      </p>
      <h1 tabIndex={-1} ref={headingRef}>
        {draft.movementName}
      </h1>
      <p className="phase-title">{phase?.title}</p>
      <p className="clock" aria-hidden="true">
        {formatClock(view.remainingMs)}
      </p>
      <p className="clock-caption">
        {formatClock(view.remainingMs)} left in the session. {formatClock(view.phaseRemainingMs)} left in this step.
      </p>
      <div className="bar" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      <p className="script">{phase?.script}</p>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {toneMessage ? (
        <p className="notice" role="status">
          {toneMessage}
        </p>
      ) : null}
      {readMessage ? (
        <p className="notice" role="status">
          {readMessage}
        </p>
      ) : null}
      <div className="dock">
        <div className="dock-primary">
          <button type="button" className="secondary" onClick={paused ? onResume : onPause}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              if (!canSpeak()) {
                setReadMessage("Read-aloud is not available in this browser. The script stays on screen.");
                return;
              }
              setReadMessage("");
              onRead();
            }}
          >
            {speaking ? "Stop reading" : "Read this step"}
          </button>
          {view.phaseIndex < draft.phases.length - 1 ? (
            <button type="button" className="secondary" onClick={onNext}>
              Next step
            </button>
          ) : (
            <button type="button" className="secondary" onClick={onCheckIn}>
              Finish and log
            </button>
          )}
        </div>
        {phase?.id === "echo" ? (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              primeAudio();
              const played = playEchoTones(draft.toneFrequency);
              setToneMessage(
                played
                  ? "Three tones playing."
                  : "This browser could not play tones. Count three quiet repetitions instead.",
              );
            }}
          >
            Play timing tones
          </button>
        ) : null}
        <button type="button" className="primary" onClick={onCheckIn}>
          Log how this feels
        </button>
        <label className="check">
          <input type="checkbox" checked={autoRead} onChange={(event) => onAutoRead(event.target.checked)} />
          Read each step aloud
        </label>
        <p className="hint">Keyboard: Space pauses, N is the next step, R reads this step.</p>
      </div>
    </>
  );
}
