import type { Ref } from "react";
import type { EnergyLevel, PictureLevel, StiffnessLevel } from "../domain/cues";
import { MOVEMENTS, REGIONS } from "../domain/movements";

const DURATIONS = [5, 8, 10, 12, 15];

type PracticeScreenProps = {
  headingRef: Ref<HTMLHeadingElement>;
  selectedId: string | null;
  minutes: number;
  picture: PictureLevel;
  energy: EnergyLevel;
  stiffness: StiffnessLevel;
  autoRead: boolean;
  streakLabel: string;
  notice: string;
  resumeName: string | null;
  onSelect: (id: string) => void;
  onMinutes: (minutes: number) => void;
  onPicture: (value: PictureLevel) => void;
  onEnergy: (value: EnergyLevel) => void;
  onStiffness: (value: StiffnessLevel) => void;
  onAutoRead: (value: boolean) => void;
  onStart: () => void;
  onResume: () => void;
  onDiscard: () => void;
};

export function PracticeScreen({
  headingRef,
  selectedId,
  minutes,
  picture,
  energy,
  stiffness,
  autoRead,
  streakLabel,
  notice,
  resumeName,
  onSelect,
  onMinutes,
  onPicture,
  onEnergy,
  onStiffness,
  onAutoRead,
  onStart,
  onResume,
  onDiscard,
}: PracticeScreenProps) {
  return (
    <>
      <p className="disclaimer">Your ratings stay in this browser. This is practice, not medical advice.</p>
      {streakLabel ? <p className="streak-pill">{streakLabel}</p> : null}
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}
      {resumeName ? (
        <section className="banner">
          <h2>Unfinished practice</h2>
          <p>{resumeName} is still on the timer. Starting a new practice discards it.</p>
          <div className="row">
            <button type="button" className="primary" onClick={onResume}>
              Resume {resumeName}
            </button>
            <button type="button" className="secondary" onClick={onDiscard}>
              Discard practice
            </button>
          </div>
        </section>
      ) : null}
      <h1 tabIndex={-1} ref={headingRef}>
        Practice a movement
      </h1>
      <p className="lede">Pick one movement, choose a length, and follow the timer. You can read the script or have the browser read it.</p>
      {REGIONS.map((region) => (
        <fieldset key={region}>
          <legend>{region}</legend>
          <div className="movement-grid">
            {MOVEMENTS.filter((movement) => movement.region === region).map((movement) => (
              <button
                key={movement.id}
                type="button"
                className="choice"
                aria-pressed={selectedId === movement.id}
                aria-label={movement.name}
                onClick={() => onSelect(movement.id)}
              >
                <span className="choice-title">{movement.name}</span>
                <span className="choice-copy">{movement.summary}</span>
                {selectedId === movement.id ? <span className="choice-state">Selected</span> : null}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset>
        <legend>How long?</legend>
        <div className="duration-row">
          {DURATIONS.map((duration) => (
            <button
              key={duration}
              type="button"
              className="choice duration"
              aria-pressed={minutes === duration}
              onClick={() => onMinutes(duration)}
            >
              {duration} minutes
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Tune the script</legend>
        <p className="hint">Optional. This only changes the wording. You rate the session afterward.</p>
        <ChipGroup
          label="Picture"
          value={picture}
          options={[
            ["faint", "Faint"],
            ["some", "Some detail"],
            ["clear", "Clear"],
          ]}
          onChange={onPicture}
        />
        <ChipGroup
          label="Energy"
          value={energy}
          options={[
            ["tired", "Tired"],
            ["okay", "Okay"],
            ["fresh", "Fresh"],
          ]}
          onChange={onEnergy}
        />
        <ChipGroup
          label="Stiffness"
          value={stiffness}
          options={[
            ["high", "High"],
            ["some", "Some"],
            ["low", "Low"],
          ]}
          onChange={onStiffness}
        />
      </fieldset>
      <label className="check">
        <input type="checkbox" checked={autoRead} onChange={(event) => onAutoRead(event.target.checked)} />
        Read each step aloud
      </label>
      <button type="button" className="primary start" onClick={onStart} aria-disabled={!selectedId}>
        Start {minutes}-minute session
      </button>
      {!selectedId ? <p className="hint">Choose a movement to begin.</p> : null}
    </>
  );
}

function ChipGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div className="chip-block">
      <p className="chip-label" id={`${label}-label`}>
        {label}
      </p>
      <div className="duration-row" role="group" aria-labelledby={`${label}-label`}>
        {options.map(([option, text]) => (
          <button
            key={option}
            type="button"
            className="choice duration"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
