export function smoothAngle(
    current: number,
    previous: number | null,
    alpha: number
) : number {
    let prevAngle = 0
    if (previous == null) {
        prevAngle = current;
    } else {
        prevAngle = previous;
    }

    return alpha * current + (1 - alpha) * prevAngle;
}
