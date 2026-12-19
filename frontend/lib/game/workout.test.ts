import { expect, test } from "vitest";
import { applyExercise } from "./workout";

test.each([
    ["pushup", "valid", 16, 3],
    ["squat", "valid", 15, 4],
    ["pushup", "rejected", 15, 3],
    ["squat", "rejected", 15, 3]
] as const)("%s with a %s result awards the correct stats", (exercise, result, strength, agility) => {
    const player = Object.freeze({ strength: 15, agility: 3, level: 2, xp: 80 });

    const updated = applyExercise(player, exercise, result);

    expect(updated).toEqual({ ...player, strength, agility });
    expect(updated).not.toBe(player);
});
