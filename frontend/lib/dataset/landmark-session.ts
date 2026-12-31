import type { PosePoint } from "../pose/arm-chain";

export type DatasetLabel = "pushup" | "squat" | "idle" | "other" | "transition";

export type LandmarkFrame = {
  timestampMs: number;
  label: DatasetLabel | null;
  landmarks: PosePoint[];
};

export type LandmarkSession = {
  schemaVersion: 2;
  sessionId: string;
  startedAt: string;
  imageWidth: number;
  imageHeight: number;
  frames: LandmarkFrame[];
};

export const IDLE_CONFIRMATION_MS = 10_000;
export const TRANSITION_BUFFER_MS = 5_000;
export const LANDMARK_SAMPLE_INTERVAL_MS = 100;

export function markRecentFramesTransition(
  frames: LandmarkFrame[],
  endTimestampMs: number,
  bufferMs = TRANSITION_BUFFER_MS
): LandmarkFrame[] {
  const startTimestampMs = Math.max(0, endTimestampMs - bufferMs);

  return frames.map((frame) =>
    frame.timestampMs >= startTimestampMs && frame.timestampMs <= endTimestampMs
      ? { ...frame, label: "transition" }
      : frame
  );
}

export function markRecentFramesIdle(
  frames: LandmarkFrame[],
  endTimestampMs: number,
  intervalMs = IDLE_CONFIRMATION_MS
): LandmarkFrame[] {
  const startTimestampMs = Math.max(0, endTimestampMs - intervalMs);

  return frames.map((frame) =>
    frame.timestampMs >= startTimestampMs && frame.timestampMs <= endTimestampMs
      ? { ...frame, label: "idle" }
      : frame
  );
}
