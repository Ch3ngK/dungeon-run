import type { MovementDirection } from "./movement";

export type PushupPhase = "unknown" | "up" | "lowering" | "down" | "rising";
export type PhaseTransition = {
    phase: PushupPhase;
    repCompleted: boolean;
};

export function advancePushupPhase(
    currentPhase: PushupPhase,
    elbowAngle: number,
    direction: MovementDirection,
    postureValid: boolean
): PhaseTransition {

    if (!postureValid) {
        return { phase: "unknown", repCompleted: false };
    }

    if (currentPhase === "unknown" && elbowAngle >= 160) {
        return { phase: "up", repCompleted: false };
    }

    if (currentPhase === "up" && direction === "decreasing") {
        return { phase: "lowering", repCompleted: false };
    }

    return { phase: currentPhase, repCompleted: false };
}
