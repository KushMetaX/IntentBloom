import { getMovement } from "./movements";
import { DEFAULT_CUES, type Phase, type Protocol, type ScriptCues } from "./types";

export function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return 10;
  return Math.min(15, Math.max(5, Math.round(value)));
}

export function clampScore(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(10, Math.max(0, Math.round(value)));
}

/** Integer phase lengths that add up to the chosen session. */
export function phaseSeconds(minutes: number): [number, number, number, number, number] {
  const total = clampMinutes(minutes) * 60;
  const rounded = clampMinutes(minutes);
  let settle = rounded >= 12 ? 120 : 60;
  let prime = rounded >= 10 ? 90 : 60;
  let echo = 60;
  let close = rounded >= 10 ? 90 : 60;
  let rehearse = total - (settle + prime + echo + close);
  if (rehearse < 120) {
    settle = 45;
    prime = 45;
    echo = 45;
    close = 45;
    rehearse = total - 180;
  }
  return [settle, prime, rehearse, echo, close];
}

function sensoryLine(sensation: number): string {
  if (sensation <= 3) return "Lean on the picture, the timing, and a gentle sense of weight.";
  if (sensation >= 8) return "Use the texture, the joint position, and the speed you notice.";
  return "Follow any warmth, pressure, or tingling that is already there.";
}

function pacingLine(fatigue: number): string {
  if (fatigue >= 7) return "Keep each repetition brief and easy.";
  return "Hold each imagined repetition for one calm breath.";
}

function stiffnessLine(spasticity: number): string {
  if (spasticity >= 6) return "Picture the movement staying loose and smooth, without bracing.";
  return "Let the movement feel spacious rather than forced.";
}

function confidenceLine(confidence: number): string {
  if (confidence <= 4) {
    return "Begin with a smaller, safer version of the movement. Let the picture grow clearer only if that feels okay.";
  }
  return "Trust the clearest picture you can hold comfortably.";
}

export function buildProtocol(
  movementId: string,
  minutes: number,
  cues: Partial<ScriptCues> = {},
): Protocol {
  const movement = getMovement(movementId);
  const length = clampMinutes(minutes);
  const sensation = clampScore(cues.sensation ?? DEFAULT_CUES.sensation, DEFAULT_CUES.sensation);
  const fatigue = clampScore(cues.fatigue ?? DEFAULT_CUES.fatigue, DEFAULT_CUES.fatigue);
  const spasticity = clampScore(cues.spasticity ?? DEFAULT_CUES.spasticity, DEFAULT_CUES.spasticity);
  const confidence = clampScore(cues.confidence ?? DEFAULT_CUES.confidence, DEFAULT_CUES.confidence);
  const [settle, prime, rehearse, echo, close] = phaseSeconds(length);
  const name = movement.name.toLowerCase();

  const phases: Phase[] = [
    {
      id: "settle",
      title: "Settle and breathe",
      seconds: settle,
      script: `Let the breath slow down. Soften the jaw and the shoulders. Today's movement is ${name}. Bring your attention to ${movement.cue}.`,
    },
    {
      id: "prime",
      title: "Prime the picture",
      seconds: prime,
      script: `Say this inwardly: I am rehearsing ${name}. ${sensoryLine(sensation)} ${confidenceLine(confidence)}`,
    },
    {
      id: "rehearse",
      title: "Rehearse the movement",
      seconds: rehearse,
      script: `Picture this. ${movement.scene}. Notice ${movement.cue}. The aim is ${movement.goal}. ${pacingLine(fatigue)} ${stiffnessLine(spasticity)}`,
    },
    {
      id: "echo",
      title: "Echo the movement",
      seconds: echo,
      script: `Three soft tones. With each tone, imagine one quiet repetition of ${name}. Keep it precise and repeatable. You can play the tones when you are ready.`,
    },
    {
      id: "close",
      title: "Close",
      seconds: close,
      script:
        "Hold the clearest picture for one slow breath. A short practice still counts. When you are ready, note how it felt.",
    },
  ];

  return {
    movementId: movement.id,
    movementName: movement.name,
    minutes: length,
    toneFrequency: movement.frequency,
    phases,
    fullScript: phases.map((phase) => phase.script).join(" "),
  };
}
