export interface PlayerState {
    strength: number;
    agility: number;
    xp: number;
    level: number;
}

export function createPlayer(): PlayerState {
    return {
        strength: 10,
        agility: 0,
        xp: 0,
        level: 1
    };
}