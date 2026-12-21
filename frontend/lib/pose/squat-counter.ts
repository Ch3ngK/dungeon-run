export type SquatPhase = "up" | "down" | "unknown";

export type SquatTransition = {
    stage: SquatPhase;
    repCompleted: boolean;
};

export function advanceSquatPhase(
    currentStage: SquatPhase,
    kneeAngle: number
): SquatTransition {
    if (currentStage === "unknown" && kneeAngle >= 160) {
        return { stage: "up", repCompleted: false };
    }

    if (currentStage === "up" && kneeAngle <= 100) {
        return { stage: "down", repCompleted: false };
    }

    if (currentStage === "down" && kneeAngle >= 160) {
        return { stage: "up", repCompleted: true };
    }

    return { stage: currentStage, repCompleted: false };
}
