import type { PlayerState } from "./player";
import { nextStrength, type RepResult } from "./strength";

export type ExerciseType = "pushup" | "squat";

export function applyPushUp(
    player: PlayerState,
    result: RepResult
): PlayerState {
    const newStrength = nextStrength(player.strength, result);
    return {
        ...player,
        strength: newStrength
    };
}

export function applySquat(
    player: PlayerState,
    result: RepResult
): PlayerState {
    return {
        ...player,
        agility: result === "valid" ? player.agility + 1 : player.agility
    };
}

export function applyExercise(
    player: PlayerState,
    exercise: ExerciseType,
    result: RepResult
): PlayerState {
    switch (exercise) {
        case "pushup":
            return applyPushUp(player, result);
        case "squat":
            return applySquat(player, result);
    }
}
