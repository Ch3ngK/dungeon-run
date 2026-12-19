export type RepResult = "valid" | "rejected";

export function nextStrength(strength: number, result: RepResult): number {
  let newStrength = strength
  if (result === "valid") {
    newStrength += 1
  }

  return newStrength;
}
