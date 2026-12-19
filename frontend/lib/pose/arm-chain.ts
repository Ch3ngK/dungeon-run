export type PosePoint = {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
};

export type ArmChain = {
  shoulder: PosePoint | undefined;
  elbow: PosePoint | undefined;
  wrist: PosePoint | undefined;
};

export type ArmCandidate = {
  side: "left" | "right";
  shoulder: PosePoint;
  elbow: PosePoint;
  wrist: PosePoint;
  averageVisibility: number;
};

function buildArmCandidate(
  side: ArmCandidate["side"],
  chain: ArmChain
): ArmCandidate | undefined {
  const { shoulder, elbow, wrist } = chain;

  if (!shoulder || !elbow || !wrist) return undefined;

  if (
    typeof shoulder.visibility !== "number" || shoulder.visibility <= 0.5 ||
    typeof elbow.visibility !== "number" || elbow.visibility <= 0.5 ||
    typeof wrist.visibility !== "number" || wrist.visibility <= 0.5
  ) {
    return undefined;
  }

  return {
    side,
    shoulder,
    elbow,
    wrist,
    averageVisibility:
      (shoulder.visibility + elbow.visibility + wrist.visibility) / 3,
  };
}

export function chooseArmChain(
  left: ArmChain,
  right: ArmChain
): ArmCandidate | undefined {
  const leftCandidate = buildArmCandidate("left", left);
  const rightCandidate = buildArmCandidate("right", right);

  if (!leftCandidate) return rightCandidate;
  if (!rightCandidate) return leftCandidate;
  const scoreDifference = Math.abs(
    leftCandidate.averageVisibility - rightCandidate.averageVisibility
  );
  if (scoreDifference < 1e-9) {
    return undefined;
  }

  return leftCandidate.averageVisibility > rightCandidate.averageVisibility
    ? leftCandidate
    : rightCandidate;
}
