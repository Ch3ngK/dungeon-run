import { PlayerState } from "./player";

export interface CombatStats {
    attack: number,
    maxHealth: number,
    maxMana: number
};

export function calculateCombatStats(
    player: PlayerState
): CombatStats {
    const playerLevel = player.level;
    const playerStrength = player.strength;
    const playerAgility = player.agility;
    const ATK = 5 + 2 * (playerLevel - 1) + (playerStrength - 10);
    const HP = 100 + 10 * (playerLevel - 1);
    const MP = 60 + 8 * (playerLevel - 1) + 5 * (playerAgility);

    return {
        attack: ATK,
        maxHealth: HP,
        maxMana: MP
    };
}

export function calculateDamage(
    attack: number,
    skillMultiplier: number
): number {
    if (attack < 0 || skillMultiplier < 0) {
        return 0;
    }

    const damage = Math.floor(attack * skillMultiplier)
    return damage;
}
