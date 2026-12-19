import { expect, test } from "vitest";
import { createPlayer } from "./player";

test("createPlayer() should produce the correct starting statistics", () => {
    const player = createPlayer();
    expect(player).toEqual({
        strength: 10,
        agility: 0,
        xp: 0,
        level: 1
    });
});

test("changing one player leaves a separately created player untouched", () => {
    const first = createPlayer();
    const second = createPlayer();

    first.strength = 25;

    expect(first).not.toBe(second);
    expect(second.strength).toBe(10);
});
