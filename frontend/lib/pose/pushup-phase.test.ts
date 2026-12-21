import { describe, expect, it } from "vitest";
import { advancePushupPhase, type PushupPhase } from "./pushup-phase";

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

  it("enters down when the angle is below the threshold", () => {
    expect(advancePushupPhase("lowering", 100, "decreasing", true)).toEqual({
      phase: "down",
      repCompleted: false,
    });
  });

  it("returns to up phase when partial descent is detected", () => {
    expect(advancePushupPhase("lowering", 160, "increasing", true)).toEqual({
      phase: "up",
      repCompleted: false,
    });
  });

  it("stay lowering when reversing before reaching the bottom", () => {
    expect(advancePushupPhase("lowering", 150, "increasing", true)).toEqual({
      phase: "lowering",
      repCompleted: false,
    });
  });

  it("recognise the rising phase", () => {
    expect(advancePushupPhase("down", 95, "increasing", true)).toEqual({
      phase: "rising",
      repCompleted: false,
    });
  });

  it("stays down while the angle is stationary", () => {
    expect(advancePushupPhase("down", 95, "stationary", true)).toEqual({
      phase: "down",
      repCompleted: false,
    });
  });

  it("completes a rep when rising reaches full extension", () => {
    expect(advancePushupPhase("rising", 160, "increasing", true)).toEqual({
      phase: "up",
      repCompleted: true,
    });
  });

  it("does not complete a rep before full extension", () => {
    expect(advancePushupPhase("rising", 159, "increasing", true)).toEqual({
      phase: "rising",
      repCompleted: false,
    });
  });

  it("completes exactly one rep across a full push-up sequence", () => {
    const frames = [
      { angle: 170, direction: "stationary" },
      { angle: 130, direction: "decreasing" },
      { angle: 95, direction: "decreasing" },
      { angle: 110, direction: "increasing" },
      { angle: 160, direction: "increasing" },
      { angle: 170, direction: "stationary" },
    ] as const;

    let phase: PushupPhase = "unknown";
    let completedReps = 0;

    for (const frame of frames) {
      const result = advancePushupPhase(
        phase,
        frame.angle,
        frame.direction,
        true
      );
      phase = result.phase;
      if (result.repCompleted) completedReps += 1;
    }

    expect(phase).toBe("up");
    expect(completedReps).toBe(1);
  });

});
