export type PushupStage = "up" | "down" | "unknown";

// Provisional cutoff from the learner's side-on camera observations.
export const MAX_PUSHUP_TORSO_INCLINATION_DEG = 61;

export type PushupTransition = {
  stage: PushupStage;
  repCompleted: boolean;
};

export function advancePushupStage(
  currentStage: PushupStage,
  elbowAngle: number,
  torsoInclination: number | null
): PushupTransition {
  if (
    torsoInclination === null ||
    torsoInclination >= MAX_PUSHUP_TORSO_INCLINATION_DEG
  ) {
    return { stage: "unknown", repCompleted: false };
  }

  let nextStage = currentStage;
  if (elbowAngle <= 100) nextStage = "down";

  if (elbowAngle >= 160 && currentStage === "down") {
    return { stage: "up", repCompleted: true };
  }

  return { stage: nextStage, repCompleted: false };
}
