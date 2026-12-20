import type { PosePoint } from "./arm-chain";

export function angleDeg(a: PosePoint, b: PosePoint, c: PosePoint) {
  // angle at b from ba to bc
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;

  const dot = abx * cbx + aby * cby;
  const mag1 = Math.sqrt(abx * abx + aby * aby);
  const mag2 = Math.sqrt(cbx * cbx + cby * cby);
  if (mag1 === 0 || mag2 === 0) return 180;

  let cos = dot / (mag1 * mag2);
  cos = Math.max(-1, Math.min(1, cos));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function relativeDistance(
  a: PosePoint,
  b: PosePoint,
  scaleA: PosePoint,
  scaleB: PosePoint,
  imageWidth: number,
  imageHeight: number
): number | null {
  if (
    !Number.isFinite(imageWidth) || imageWidth <= 0 ||
    !Number.isFinite(imageHeight) || imageHeight <= 0
  ) {
    return null;
  }

  const dx = (a.x - b.x) * imageWidth;
  const dy = (a.y - b.y) * imageHeight;
  const scaleDx = (scaleA.x - scaleB.x) * imageWidth;
  const scaleDy = (scaleA.y - scaleB.y) * imageHeight;

  const measuredDistance = Math.hypot(dx, dy);
  const bodyScale = Math.hypot(scaleDx, scaleDy);
  if (bodyScale === 0) return null;

  const ratio = measuredDistance / bodyScale;
  return Number.isFinite(ratio) ? ratio : null;
}
