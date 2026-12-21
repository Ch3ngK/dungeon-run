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

    if (currentPhase === "lowering" && elbowAngle <= 100) {
        return { phase: "down", repCompleted: false };
    }

    if (currentPhase === "lowering" && direction === "increasing" && elbowAngle >= 160) {
        return { phase: "up", repCompleted: false };
    }

    if (currentPhase === "down" && direction === "increasing") {
        return { phase: "rising", repCompleted: false };
    }

    if (currentPhase === "rising" && elbowAngle >= 160) {
        return { phase: "up", repCompleted: true };
    }

    return { phase: currentPhase, repCompleted: false };
}
