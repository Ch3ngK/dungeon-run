import { assert, expect, test } from "vitest";
import { calculateCombatStats, calculateDamage } from "./combat";
import { createPlayer } from "./player";
import { addXP } from "./progression";
import { deserialisePlayer, serialisePlayer } from "./storage";
import { applyExercise } from "./workout";

test("training and level bonuses still affect combat after reloading a save", () => {
    const stronger = applyExercise(createPlayer(), "pushup", "valid");
    const trained = applyExercise(stronger, "squat", "valid");
    const levelled = addXP(trained, 120);

    const restored = deserialisePlayer(serialisePlayer(levelled));
    assert.isNotNull(restored);
    expect(restored).toEqual({ strength: 11, agility: 1, level: 2, xp: 20 });

    const stats = calculateCombatStats(restored);
    expect(stats).toEqual({ attack: 8, maxHealth: 110, maxMana: 73 });
    expect(calculateDamage(stats.attack, 1.8)).toBe(14);
});
