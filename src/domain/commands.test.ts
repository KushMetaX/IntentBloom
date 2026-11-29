import { describe, expect, it } from "vitest";
import { parseCommand } from "./commands";

describe("parseCommand", () => {
  it("understands the practice commands", () => {
    expect(parseCommand("start session")).toEqual({ type: "start" });
    expect(parseCommand("please pause")).toEqual({ type: "pause" });
    expect(parseCommand("next step")).toEqual({ type: "next" });
    expect(parseCommand("read aloud")).toEqual({ type: "read" });
    expect(parseCommand("stop reading")).toEqual({ type: "stop-reading" });
    expect(parseCommand("check in")).toEqual({ type: "end" });
  });

  it("selects movements, duration, theme, and the progress log", () => {
    expect(parseCommand("wrist extension")).toEqual({ type: "movement", id: "wrist-extension" });
    expect(parseCommand("ankle")).toEqual({ type: "movement", id: "ankle-dorsiflexion" });
    expect(parseCommand("duration 12 minutes")).toEqual({ type: "duration", minutes: 12 });
    expect(parseCommand("for 3 minutes")).toEqual({ type: "duration", minutes: 5 });
    expect(parseCommand("dark mode")).toEqual({ type: "theme", theme: "dark" });
    expect(parseCommand("high contrast")).toEqual({ type: "theme", theme: "contrast" });
    expect(parseCommand("show my twin")).toEqual({ type: "nav", screen: "progress" });
  });

  it("captures a spoken rating without treating the number as a duration", () => {
    expect(parseCommand("log tingle level 7")).toEqual({ type: "rating", field: "sensation", value: 7 });
    expect(parseCommand("spasticity 12")).toEqual({ type: "rating", field: "spasticity", value: 10 });
    expect(parseCommand("hello there")).toEqual({ type: "none" });
  });
});
