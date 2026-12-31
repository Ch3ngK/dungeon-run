"use client";

import React, { useEffect, useRef, useState } from "react";
import type { PosePoint } from "@/lib/pose/arm-chain";
import {
  IDLE_CONFIRMATION_MS,
  LANDMARK_SAMPLE_INTERVAL_MS,
  markRecentFramesIdle,
  markRecentFramesTransition,
  type DatasetLabel,
  type LandmarkSession,
} from "@/lib/dataset/landmark-session";

type PoseResults = { poseLandmarks?: PosePoint[] };
type PoseInstance = {
  setOptions: (options: {
    modelComplexity: number;
    smoothLandmarks: boolean;
    enableSegmentation: boolean;
    minDetectionConfidence: number;
    minTrackingConfidence: number;
  }) => void;
  onResults: (callback: (results: PoseResults) => void) => void;
  send: (input: { image: HTMLVideoElement }) => Promise<void>;
  close: () => void | Promise<void>;
};

export default function DataCollectionPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recordingRef = useRef(false);
  const sessionRef = useRef<LandmarkSession | null>(null);
  const sessionStartPerfRef = useRef(0);
  const lastSamplePerfRef = useRef(0);
  const labelRef = useRef<DatasetLabel | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [label, setLabel] = useState<DatasetLabel | null>(null);
  const [session, setSession] = useState<LandmarkSession | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [detectedLandmarks, setDetectedLandmarks] = useState(0);
  const [visibleLandmarks, setVisibleLandmarks] = useState(0);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!videoRef.current) return;
    const videoElement = videoRef.current as HTMLVideoElement;

    let stopped = false;
    let animationFrame = 0;
    let stream: MediaStream | null = null;
    let pose: PoseInstance | null = null;

    async function startCameraAndPose() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        videoElement.srcObject = stream;
        await videoElement.play();
        setImageSize({
          width: videoElement.videoWidth,
          height: videoElement.videoHeight,
        });

        const poseModule = await import("@mediapipe/pose");
        const Pose = (poseModule as unknown as {
          Pose: new (options: { locateFile: (file: string) => string }) => PoseInstance;
        }).Pose;
        const poseInstance = new Pose({
          locateFile: (file: string) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });
        pose = poseInstance;
        poseInstance.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        poseInstance.onResults((results: PoseResults) => {
          const landmarks = results.poseLandmarks ?? [];
          setError(null);
          setDetectedLandmarks(landmarks.length);
          setVisibleLandmarks(
            landmarks.filter((point) => (point.visibility ?? 0) > 0.5).length
          );

          const now = performance.now();
          if (
            !recordingRef.current ||
            !sessionRef.current ||
            now - lastSamplePerfRef.current < LANDMARK_SAMPLE_INTERVAL_MS
          ) {
            return;
          }

          lastSamplePerfRef.current = now;
          const timestampMs = Math.round(now - sessionStartPerfRef.current);
          sessionRef.current.frames.push({
            timestampMs,
            label: labelRef.current,
            landmarks: landmarks.map((point) => ({ ...point })),
          });
          setFrameCount(sessionRef.current.frames.length);
        });
        setCameraReady(true);

        const tick = async () => {
          if (stopped) return;
          if (videoElement.readyState >= 2) {
            try {
              await poseInstance.send({ image: videoElement });
            } catch (cause) {
              setError(
                cause instanceof Error
                  ? `Pose inference failed: ${cause.message}`
                  : "Pose inference failed while processing a camera frame."
              );
            }
          }
          if (!stopped) animationFrame = requestAnimationFrame(tick);
        };
        animationFrame = requestAnimationFrame(tick);
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not open the camera or pose tracker."
        );
      }
    }

    void startCameraAndPose();
    return () => {
      stopped = true;
      cancelAnimationFrame(animationFrame);
      stream?.getTracks().forEach((track) => track.stop());
      if (pose) void pose.close();
      videoElement.srcObject = null;
    };
  }, []);

  function startRecording() {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) return;

    const nextSession: LandmarkSession = {
      schemaVersion: 2,
      sessionId: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      imageWidth: video.videoWidth,
      imageHeight: video.videoHeight,
      frames: [],
    };
    sessionRef.current = nextSession;
    sessionStartPerfRef.current = performance.now();
    lastSamplePerfRef.current = 0;
    labelRef.current = null;
    recordingRef.current = true;
    setSession(nextSession);
    setFrameCount(0);
    setLabel(null);
    setRecording(true);
  }

  function stopRecording() {
    recordingRef.current = false;
    setRecording(false);
  }

  function chooseLabel(nextLabel: DatasetLabel) {
    labelRef.current = nextLabel;
    setLabel(nextLabel);
  }

  function markIdle() {
    const currentSession = sessionRef.current;
    if (!currentSession) return;

    const elapsedMs = Math.round(performance.now() - sessionStartPerfRef.current);
    if (elapsedMs < IDLE_CONFIRMATION_MS) return;

    const updatedSession = {
      ...currentSession,
      frames: markRecentFramesIdle(currentSession.frames, elapsedMs),
    };
    sessionRef.current = updatedSession;
    labelRef.current = "idle";
    setSession(updatedSession);
    setLabel("idle");
  }

  function markTransition() {
    const currentSession = sessionRef.current;
    if (!currentSession) return;

    const elapsedMs = Math.round(performance.now() - sessionStartPerfRef.current);
    const updatedSession = {
      ...currentSession,
      frames: markRecentFramesTransition(currentSession.frames, elapsedMs),
    };
    sessionRef.current = updatedSession;
    labelRef.current = "transition";
    setSession(updatedSession);
    setLabel("transition");
  }

  function downloadSession() {
    const currentSession = sessionRef.current;
    if (!currentSession) return;

    const blob = new Blob([JSON.stringify(currentSession, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `landmarks-${currentSession.sessionId}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const unlabeledFrames = session?.frames.filter((frame) => frame.label === null).length ?? 0;
  const canMarkIdle = recording && sessionStartPerfRef.current > 0 &&
    performance.now() - sessionStartPerfRef.current >= IDLE_CONFIRMATION_MS;

  return (
    <main style={styles.page}>
      <section style={styles.panel}>
        <h1 style={styles.heading}>Local Landmark Session Recorder</h1>
        <p style={styles.copy}>
          Captures pose landmarks about ten times per second. It saves no video and exports only when you download a session.
        </p>

        {error ? <p role="alert" style={styles.error}>{error}</p> : null}
        <video ref={videoRef} muted playsInline style={styles.video} />
        <p style={styles.copy}>
          Camera: {cameraReady ? "ready" : "opening"} · Image: {imageSize.width}×{imageSize.height} · Landmarks: {detectedLandmarks}/33 · Visible (&gt;0.5): {visibleLandmarks}/33
        </p>

        <div style={styles.row}>
          <button
            onClick={startRecording}
            disabled={!cameraReady || imageSize.width <= 0 || imageSize.height <= 0 || recording || !!session}
          >
            Start session
          </button>
          <button onClick={stopRecording} disabled={!recording}>Stop session</button>
          <button onClick={downloadSession} disabled={!session || recording || frameCount === 0}>
            Download JSON
          </button>
          <button
            onClick={() => {
              if (!recording && window.confirm("Discard this in-memory session?")) {
                sessionRef.current = null;
                setSession(null);
                setFrameCount(0);
                setLabel(null);
                labelRef.current = null;
              }
            }}
            disabled={!session || recording}
          >
            Clear session
          </button>
        </div>

        <h2 style={styles.subheading}>Current frame label: {label ?? "unlabelled"}</h2>
        <div style={styles.row}>
          <button onClick={() => chooseLabel("pushup")} disabled={!recording}>Label push-up</button>
          <button onClick={() => chooseLabel("squat")} disabled={!recording}>Label squat</button>
          <button onClick={markIdle} disabled={!canMarkIdle}>
            Mark previous 10 seconds idle
          </button>
          <button onClick={markTransition} disabled={!recording}>
            Mark transition (previous 5 seconds)
          </button>
          <button onClick={() => chooseLabel("other")} disabled={!recording}>Label other</button>
        </div>
        <p style={styles.copy}>
          Mark idle after ten seconds without exercise activity. Mark transition when changing activities; it relabels the previous five seconds and continues until you select another label. Transition frames are excluded from model training.
        </p>
        <p style={styles.copy}>
          Frames: {frameCount} · Unlabelled: {unlabeledFrames} · Session: {session?.sessionId ?? "not started"}
        </p>
      </section>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#0b1020",
    color: "#e5e7eb",
    padding: 24,
    display: "grid",
    placeItems: "center",
  },
  panel: {
    width: "min(880px, 100%)",
    padding: 24,
    borderRadius: 16,
    background: "#111827",
    border: "1px solid #334155",
  },
  heading: { marginTop: 0, fontSize: 26 },
  subheading: { fontSize: 18, marginTop: 22 },
  copy: { color: "#cbd5e1", lineHeight: 1.5 },
  error: { color: "#fca5a5" },
  video: {
    display: "block",
    width: "min(100%, 640px)",
    maxHeight: 420,
    margin: "16px auto",
    objectFit: "cover",
    transform: "scaleX(-1)",
    borderRadius: 12,
    background: "#020617",
  },
  row: { display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 },
};
