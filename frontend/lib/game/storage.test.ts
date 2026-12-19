import { expect, test } from "vitest";
import { createPlayer } from "./player";
import { deserialisePlayer, serialisePlayer } from "./storage";

test("a new player is stored as one JSON string with numeric stats", () => {
    const player = createPlayer();
    const saved = serialisePlayer(player);

    expect(typeof saved).toBe("string");
    expect(JSON.parse(saved)).toEqual(player);
});

test("saving and loading restores an independent level 10 player", () => {
    const player = Object.freeze({ strength: 35, agility: 12, xp: 199, level: 10 });
    const restored = deserialisePlayer(serialisePlayer(player));

    expect(restored).toEqual(player);
    expect(restored).not.toBe(player);
});

test.each(["", "{broken", "null", "[]", "42"])("invalid save %j returns null", (data) => {
    expect(deserialisePlayer(data)).toBeNull();
});

test.each(["strength", "agility", "xp", "level"])("rejects a save missing %s", (field) => {
    // JSON.stringify omits properties whose value is undefined.
    const saved = JSON.stringify({ ...createPlayer(), [field]: undefined });

    expect(deserialisePlayer(saved)).toBeNull();
});

test.each([
    { strength: "10" },
    { agility: -1 },
    { xp: -5 },
    { level: 0 },
    { level: 1.5 }
])("rejects a save with invalid fields %j", (fields) => {
    const saved = JSON.stringify({ ...createPlayer(), ...fields });

    expect(deserialisePlayer(saved)).toBeNull();
});
