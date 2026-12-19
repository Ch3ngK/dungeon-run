import type { PlayerState } from "./player";

export function xpRequired(level: number): number {
    return level * 100;
}

export function addXP(
    player: PlayerState,
    amount: number
): PlayerState {
    if (amount <= 0 || !Number.isFinite(amount)) {
        return { ...player };
    }

    let level = player.level;
    let xp = player.xp + amount;

    while (xp >= xpRequired(level)) {
        xp -= xpRequired(level);
        level++;
    }

    return { ...player, xp, level };
}
