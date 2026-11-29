import { describe, expect, it } from "vitest";
import { buildProtocol, phaseSeconds } from "./protocol";

describe("phaseSeconds", () => {
  it.each([5, 6, 8, 10, 12, 15])("uses the full %i minute session", (minutes) => {
    const parts = phaseSeconds(minutes);
    expect(parts.every((part) => part > 0)).toBe(true);
    expect(parts.reduce((sum, part) => sum + part, 0)).toBe(minutes * 60);
  });
});

describe("buildProtocol", () => {
  it("clamps very short and very long requests", () => {
    expect(buildProtocol("wrist-extension", 4).minutes).toBe(5);
    expect(buildProtocol("wrist-extension", 20).minutes).toBe(15);
    expect(buildProtocol("wrist-extension", 4).phases.reduce((sum, phase) => sum + phase.seconds, 0)).toBe(300);
  });

  it("names the chosen movement in the rehearsal", () => {
    const protocol = buildProtocol("ankle-dorsiflexion", 10);
    const rehearse = protocol.phases.find((phase) => phase.id === "rehearse");
    expect(protocol.movementName).toBe("Ankle dorsiflexion");
    expect(rehearse?.script.toLowerCase()).toContain("ankle");
    expect(protocol.fullScript).toContain(rehearse?.script);
  });

  it("softens the script when fatigue, stiffness, or confidence ask for it", () => {
    const tired = buildProtocol("wrist-extension", 10, { fatigue: 9, spasticity: 8, confidence: 2, sensation: 1 });
    const script = tired.fullScript;
    expect(script).toContain("brief and easy");
    expect(script).toContain("loose and smooth");
    expect(script).toContain("smaller, safer");
    expect(script).toContain("gentle sense of weight");
  });

  it("falls back to wrist extension for an unknown movement", () => {
    expect(buildProtocol("not-a-movement", 8).movementId).toBe("wrist-extension");
  });
});
