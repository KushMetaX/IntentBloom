import type { ResolvedTheme, ThemeChoice } from "./types";

const ORDER: ThemeChoice[] = ["system", "light", "dark", "contrast"];

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): ResolvedTheme {
  if (choice === "light" || choice === "dark" || choice === "contrast") return choice;
  return prefersDark ? "dark" : "light";
}

export function cycleTheme(choice: ThemeChoice): ThemeChoice {
  const index = ORDER.indexOf(choice);
  return ORDER[(index + 1) % ORDER.length];
}

export function themeLabel(choice: ThemeChoice): string {
  if (choice === "system") return "Auto colors";
  if (choice === "light") return "Light";
  if (choice === "dark") return "Dark";
  return "High contrast";
}
