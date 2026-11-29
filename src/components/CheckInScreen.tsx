import type { Ref } from "react";
import type { Ratings } from "../domain/types";
import { ScalePicker } from "./ScalePicker";

type CheckInScreenProps = {
  headingRef: Ref<HTMLHeadingElement>;
  movementName: string;
  practicedLabel: string;
  canReturn: boolean;
  ratings: Ratings;
  onChange: (ratings: Ratings) => void;
  onSave: () => void;
  onReturn: () => void;
};

export function CheckInScreen({
  headingRef,
  movementName,
  practicedLabel,
  canReturn,
  ratings,
  onChange,
  onSave,
  onReturn,
}: CheckInScreenProps) {
  return (
    <>
      <p className="step-kicker">
        {movementName} · {practicedLabel}
      </p>
      <h1 tabIndex={-1} ref={headingRef}>
        {canReturn ? "How is it feeling?" : "How did that feel?"}
      </h1>
      <p className="lede">
        {canReturn
          ? "You can save now or return to the timer. Ratings are optional, and they stay on this device."
          : "Practice time is done. Ratings are optional, and they stay on this device."}
      </p>
      <ScalePicker
        legend="Sensation"
        hint="How vivid was the movement? 0 is faint, 10 is very clear."
        value={ratings.sensation}
        onChange={(sensation) => onChange({ ...ratings, sensation })}
      />
      <ScalePicker
        legend="Fatigue"
        hint="How tired do you feel? 0 is rested, 10 is exhausted."
        value={ratings.fatigue}
        onChange={(fatigue) => onChange({ ...ratings, fatigue })}
      />
      <ScalePicker
        legend="Stiffness"
        hint="How much stiffness or spasticity? 0 is loose, 10 is very tight."
        value={ratings.spasticity}
        onChange={(spasticity) => onChange({ ...ratings, spasticity })}
      />
      <ScalePicker
        legend="Confidence"
        hint="How sure did the picture feel? 0 is unsure, 10 is sure."
        value={ratings.confidence}
        onChange={(confidence) => onChange({ ...ratings, confidence })}
      />
      <label className="note-label" htmlFor="session-note">
        Note
      </label>
      <textarea
        id="session-note"
        value={ratings.note}
        onChange={(event) => onChange({ ...ratings, note: event.target.value })}
        maxLength={2000}
        placeholder="Optional. For example, what felt easier today."
      />
      <div className="row">
        <button type="button" className="primary" onClick={onSave}>
          Save session
        </button>
        {canReturn ? (
          <button type="button" className="secondary" onClick={onReturn}>
            Return to practice
          </button>
        ) : null}
      </div>
    </>
  );
}
