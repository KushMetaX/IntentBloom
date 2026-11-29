import type { ScriptCues } from "./types";

export type PictureLevel = "faint" | "some" | "clear";
export type EnergyLevel = "tired" | "okay" | "fresh";
export type StiffnessLevel = "high" | "some" | "low";

export function cuesFromLevels(
  picture: PictureLevel,
  energy: EnergyLevel,
  stiffness: StiffnessLevel,
): ScriptCues {
  return {
    sensation: picture === "faint" ? 2 : picture === "clear" ? 8 : 5,
    confidence: picture === "faint" ? 3 : picture === "clear" ? 8 : 5,
    fatigue: energy === "tired" ? 8 : energy === "fresh" ? 2 : 4,
    spasticity: stiffness === "high" ? 8 : stiffness === "low" ? 2 : 4,
  };
}
