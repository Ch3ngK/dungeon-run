import { describe, expect, it } from "vitest";
import { advancePushupPhase } from "./pushup-phase";

describe("advancePushupPhase", () => {
  it("resets on invalid posture even when the angle is decreasing", () => {
    expect(advancePushupPhase("up", 140, "decreasing", false)).toEqual({
      phase: "unknown",
      repCompleted: false,
    });
  });

  it("recognises the starting position at 160 degrees", () => {
    expect(advancePushupPhase("unknown", 160, "stationary", true)).toEqual({
      phase: "up",
      repCompleted: false,
    });
  });

  it("waits for full extension below the starting threshold", () => {
    expect(advancePushupPhase("unknown", 159, "unknown", true)).toEqual({
      phase: "unknown",
      repCompleted: false,
    });
  });

  it("stays up during a hold", () => {
    expect(advancePushupPhase("up", 170, "stationary", true)).toEqual({
      phase: "up",
      repCompleted: false,
    });
  });

  it("starts lowering when the angle decreases from up", () => {
    expect(advancePushupPhase("up", 140, "decreasing", true)).toEqual({
      phase: "lowering",
      repCompleted: false,
    });
  });

  it("keeps lowering before reaching the bottom", () => {
    expect(advancePushupPhase("lowering", 130, "decreasing", true)).toEqual({
      phase: "lowering",
      repCompleted: false,
    });
  });
});
