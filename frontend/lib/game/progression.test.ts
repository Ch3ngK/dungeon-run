import { expect, test } from "vitest";
import { createPlayer } from "./player";
import { addXP, xpRequired } from "./progression";

test("the XP cost increases by 100 per level", () => {
    expect(xpRequired(1)).toBe(100);
    expect(xpRequired(3)).toBe(300);
});

test.each([
    { amount: 50, level: 1, xp: 50 },
    { amount: 100, level: 2, xp: 0 },
    { amount: 350, level: 3, xp: 50 },
    { amount: -50, level: 1, xp: 0 }
])("awarding $amount XP to a new player leaves level $level and $xp XP", ({ amount, level, xp }) => {
    const player = Object.freeze(createPlayer());
    const updated = addXP(player, amount);

    expect(updated).toEqual({ ...player, level, xp });
    expect(updated).not.toBe(player);
});

test("existing XP counts towards the next level and excess XP carries over", () => {
    const player = Object.freeze({ strength: 18, agility: 4, level: 2, xp: 190 });

    expect(addXP(player, 20)).toEqual({ ...player, level: 3, xp: 10 });
});

test.each([0, -20, NaN, Infinity])("a reward of %s preserves existing progress", (amount) => {
    const player = Object.freeze({ ...createPlayer(), level: 3, xp: 60 });

    expect(addXP(player, amount)).toEqual(player);
});
