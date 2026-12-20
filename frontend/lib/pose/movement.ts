export type MovementDirection =
    | "increasing"
    | "decreasing"
    | "stationary"
    | "unknown";

export function getMovementDirection(
    currentAngle: number,
    previousAngle: number | null
): MovementDirection {
    if (previousAngle != null) {
        const delta = currentAngle - previousAngle;
        if (-3 <= delta && delta <= 3) {
            return "stationary";
        } else if (delta > 0) {
            return "increasing";
        } else if (delta < 0) {
            return "decreasing";
        }
    }

    return "unknown";
}

export function getWindowDirection(
    angles: number[]
): MovementDirection {
    const len = angles.length;
    if (len < 2) {
        return "unknown";
    }
    return getMovementDirection(angles[len - 1], angles[0]);
}

export function updateAngleWindow(
    angles: number[],
    newAngle: number,
    windowSize: number
): number[] {
    return [...angles, newAngle].slice(-windowSize);
}
