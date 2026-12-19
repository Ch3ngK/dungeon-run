import { expect, test } from "vitest";
import { nextStrength } from "./strength";

test("a valid push-up adds one strength point", () => {
    const startingStrength = 10;
    const updatedStrength = nextStrength(startingStrength, "valid");

    expect(updatedStrength).toBe(11);
});

test("a rejected push-up leaves strength unchanged", () => {
    const startingStrength = 10;
    const updatedStrength = nextStrength(startingStrength, "rejected");

    expect(updatedStrength).toBe(10);
});

test("a valid push-up increases existing strength from 26 to 27", () => {
    const startingStrength = 26;
    const updatedStrength = nextStrength(startingStrength, "valid");

    expect(updatedStrength).toBe(27);
});
