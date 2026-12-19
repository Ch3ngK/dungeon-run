import { expect, test } from "vitest";
import { calculateCombatStats, calculateDamage } from "./combat";

test.each([
    [1, 10, 0, 5, 100, 60],
    [1, 20, 0, 15, 100, 60],
    [2, 10, 0, 7, 110, 68],
    [3, 15, 4, 14, 120, 96],
    [5, 30, 10, 33, 140, 142]
])("level %i with %i STR and %i AGI", (level, strength, agility, attack, maxHealth, maxMana) => {
    const player = Object.freeze({ level, strength, agility, xp: 25 });

    expect(calculateCombatStats(player)).toEqual({ attack, maxHealth, maxMana });
});

test.each([
    [10, 1, 10],
    [10, 1.8, 18],
    [7, 0.8, 5],
    [15, 3.5, 52],
    [0, 2, 0],
    [-10, 1.5, 0],
    [10, -1.5, 0],
    [-10, -2, 0]
])("attack %i with multiplier %s deals %i damage", (attack, multiplier, damage) => {
    expect(calculateDamage(attack, multiplier)).toBe(damage);
});
