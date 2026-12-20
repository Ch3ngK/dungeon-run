import { describe, expect, it } from "vitest";
import { advancePushupStage, PushupStage } from "./pushup-counter";

describe("advancePushupStage", () => {
  it("counts a down-to-up elbow cycle while in push-up posture", () => {
    const down = advancePushupStage("unknown", 95, 33);
    const up = advancePushupStage(down.stage, 165, 33);

    expect(down).toEqual({ stage: "down", repCompleted: false });
    expect(up).toEqual({ stage: "up", repCompleted: true });
  });

  it("rejects an arm-only cycle while standing", () => {
    const down = advancePushupStage("unknown", 95, 89);
    const up = advancePushupStage(down.stage, 165, 89);

    expect(down).toEqual({ stage: "unknown", repCompleted: false });
    expect(up).toEqual({ stage: "unknown", repCompleted: false });
  });

  it("resets a pending down stage when posture leaves the gate", () => {
    const down = advancePushupStage("unknown", 95, 33);
    const standing = advancePushupStage(down.stage, 165, 89);
    const backInPosture = advancePushupStage(standing.stage, 165, 33);

    expect(standing).toEqual({ stage: "unknown", repCompleted: false });
    expect(backInPosture).toEqual({ stage: "unknown", repCompleted: false });
  });

  it("rejects a posture angle at the cutoff or with no reading", () => {
    expect(advancePushupStage("down", 165, 61)).toEqual({
      stage: "unknown",
      repCompleted: false,
    });
    expect(advancePushupStage("down", 165, null)).toEqual({
      stage: "unknown",
      repCompleted: false,
    });
  });

  it("prevents duplicate reps from threshold jitter", () => {
    const angles = [165, 100, 101, 99, 159, 160, 159, 161];

    let stage: PushupStage = "unknown";
    let reps = 0;

    for (const angle of angles) {
      const transition = advancePushupStage(stage, angle, 33);
      if (transition.repCompleted == true) {
        stage = transition.stage;
        reps += 1;
      } else {
        stage = transition.stage;
      }
    }

    expect(reps).toBe(1);
    expect(stage).toBe("up");
  });
});
