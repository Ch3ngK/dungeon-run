import { describe, expect, it } from "vitest";
import { chooseArmChain, type ArmChain, type PosePoint } from "./arm-chain";

function point(visibility: number): PosePoint {
  return { x: 0, y: 0, visibility };
}

function chain(
  shoulder: number,
  elbow: number,
  wrist: number
): ArmChain {
  return {
    shoulder: point(shoulder),
    elbow: point(elbow),
    wrist: point(wrist),
  };
}

describe("chooseArmChain", () => {
  it("returns no chain when neither side passes the visibility cutoff", () => {
    const selected = chooseArmChain(
      chain(0.9, 0.25, 0.9),
      chain(0.4, 0.85, 0.55)
    );

    expect(selected).toBeUndefined();
  });

  it("chooses the eligible side with the higher average visibility", () => {
    const selected = chooseArmChain(
      chain(0.9, 0.8, 0.7),
      chain(0.6, 0.65, 0.7)
    );

    expect(selected?.side).toBe("left");
    expect(selected?.averageVisibility).toBeCloseTo(0.8);
  });

  it("chooses the right side when its average visibility is higher", () => {
    const selected = chooseArmChain(
      chain(0.6, 0.65, 0.7),
      chain(0.9, 0.8, 0.7)
    );

    expect(selected?.side).toBe("right");
  });

  it("returns no chain when eligible sides have equal averages", () => {
    const selected = chooseArmChain(
      chain(0.8, 0.7, 0.9),
      chain(0.7, 0.9, 0.8)
    );

    expect(selected).toBeUndefined();
  });
});
