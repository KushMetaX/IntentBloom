import { useId, type KeyboardEvent } from "react";

type ScalePickerProps = {
  legend: string;
  hint: string;
  value: number | null;
  onChange: (value: number) => void;
};

export function ScalePicker({ legend, hint, value, onChange }: ScalePickerProps) {
  const hintId = useId();
  const current = value ?? 0;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "Home" && event.key !== "End") {
      return;
    }
    event.preventDefault();
    if (event.key === "Home") onChange(0);
    else if (event.key === "End") onChange(10);
    else onChange(Math.min(10, Math.max(0, current + (event.key === "ArrowRight" ? 1 : -1))));
  }

  return (
    <fieldset className="scale-field">
      <legend>{legend}</legend>
      <p id={hintId} className="hint">
        {hint}
      </p>
      <div className="scale" role="radiogroup" aria-label={legend} aria-describedby={hintId} onKeyDown={onKeyDown}>
        {Array.from({ length: 11 }, (_, score) => {
          const selected = value === score;
          const tabbable = selected || (value === null && score === 0);
          return (
            <button
              key={score}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={`${legend} ${score}`}
              tabIndex={tabbable ? 0 : -1}
              onClick={() => onChange(score)}
            >
              {score}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
