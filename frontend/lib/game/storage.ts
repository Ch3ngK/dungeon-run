import type { PlayerState } from "./player";

export function serialisePlayer(player: PlayerState): string {
    return JSON.stringify(player);
}

function isNonNegativeStat(value: unknown): value is number {
    return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function deserialisePlayer(data: string): PlayerState | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(data);
    } catch {
        return null;
    }

    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        return null;
    }

    if (!("strength" in parsed && "agility" in parsed && "xp" in parsed && "level" in parsed)) {
        return null;
    }

    const { strength, agility, xp, level } = parsed;
    if (!isNonNegativeStat(strength) || !isNonNegativeStat(agility) || !isNonNegativeStat(xp)) {
        return null;
    }
    if (typeof level !== "number" || !Number.isInteger(level) || level < 1) {
        return null;
    }

    return { strength, agility, xp, level };
}
