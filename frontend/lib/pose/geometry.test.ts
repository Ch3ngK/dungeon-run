import { describe, expect, it } from "vitest";
import { angleDeg, relativeDistance } from "./geometry";

describe("angleDeg", () => {
    it("Right angle: 90 degrees", () => {
        const a = { x: 0, y: 1 };
        const b = { x: 0, y: 0 };
        const c = { x: 1, y: 0 };
        expect(angleDeg(a, b, c)).toBeCloseTo(90);
    });

describe("relativeDistance", () => {
    it("divides pixel distance by body scale with image aspect ratio", () => {
        const elbow = { x: 0.2, y: 0.5 };
        const wrist = { x: 0.4, y: 0.5 };
        const shoulder = { x: 0.5, y: 0.1 };
        const hip = { x: 0.5, y: 0.5 };

        expect(relativeDistance(elbow, wrist, shoulder, hip, 200, 100)).toBeCloseTo(1);
    });

    it("returns null when body-scale distance is zero", () => {
        const elbow = { x: 0.2, y: 0.5 };
        const wrist = { x: 0.4, y: 0.5 };
        const samePoint = { x: 0.5, y: 0.5 };

        expect(
            relativeDistance(elbow, wrist, samePoint, samePoint, 200, 100)
        ).toBeNull();
    });

    it("returns null when image dimensions are invalid", () => {
        const point = { x: 0.5, y: 0.5 };

        expect(relativeDistance(point, point, point, point, 0, 100)).toBeNull();
    });
});

    it("Straight line: 180 degrees", () => {
        const a = { x: -1, y: 0 };
        const b = { x: 0, y: 0 };
        const c = { x: 1, y: 0 };
        expect(angleDeg(a, b, c)).toBeCloseTo(180);
    });

    it("Zero length arm: returns 180 degrees", () => {
        const a = { x: 0, y: 0 };
        const b = { x: 0, y: 0 };
        const c = { x: 1, y: 0 };
        expect(angleDeg(a, b, c)).toBeCloseTo(180);
    });
})
