import { describe, expect, it } from "vitest";
import { advanceSquatPhase, type SquatPhase } from "./squat-counter";

describe("advanceSquatPhase", () => {
  it("recognises standing from the unknown phase", () => {
    expect(advanceSquatPhase("unknown", 160)).toEqual({
      stage: "up",
      repCompleted: false,
    });
  });

  it("enters down at the 100 degree bottom threshold", () => {
    expect(advanceSquatPhase("up", 100)).toEqual({
      stage: "down",
      repCompleted: false,
    });
  });

  it("stays down at an intermediate angle", () => {
    expect(advanceSquatPhase("down", 120)).toEqual({
      stage: "down",
      repCompleted: false,
    });
  });

  it("completes a rep when down returns to standing", () => {
    expect(advanceSquatPhase("down", 160)).toEqual({
      stage: "up",
      repCompleted: true,
    });
  });

  it("counts exactly one rep across a full squat sequence", () => {
    const angles = [170, 130, 95, 120, 160, 170];
    let stage: SquatPhase = "unknown";
    let completedReps = 0;

    for (const angle of angles) {
      const result = advanceSquatPhase(stage, angle);
      stage = result.stage;
      if (result.repCompleted) completedReps += 1;
    }

    expect(stage).toBe("up");
    expect(completedReps).toBe(1);
  });

  it("does not complete a rep when down has not reached standing", () => {
    expect(advanceSquatPhase("down", 159)).toEqual({
      stage: "down",
      repCompleted: false,
    });
  });
});
