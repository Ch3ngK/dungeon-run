"""Summarize labelled landmark sessions without printing raw coordinates."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

import pandas as pd


def load_manifest(path: Path) -> list[tuple[str, str]]:
    manifest = json.loads(path.read_text(encoding="utf-8"))
    assignments: list[tuple[str, str]] = []

    for split in ("train", "validation", "test"):
        for filename in manifest.get(split, []):
            assignments.append((split, filename))

    filenames = [filename for _, filename in assignments]
    if len(filenames) != len(set(filenames)):
        raise ValueError("A session appears in more than one split.")
    if not assignments:
        raise ValueError("The split manifest does not list any sessions.")

    return assignments


def load_frame_table(
    data_dir: Path, assignments: list[tuple[str, str]]
) -> tuple[pd.DataFrame, pd.DataFrame]:
    frame_rows: list[dict[str, Any]] = []
    session_rows: list[dict[str, Any]] = []

    for split, filename in assignments:
        path = data_dir / filename
        if not path.is_file():
            raise FileNotFoundError(f"Session listed in manifest was not found: {path}")

        session = json.loads(path.read_text(encoding="utf-8"))
        frames = session.get("frames")
        if not isinstance(frames, list):
            raise ValueError(f"Session has no frames array: {path}")

        timestamps = [frame.get("timestampMs") for frame in frames]
        numeric_timestamps = [
            value for value in timestamps if isinstance(value, (int, float))
        ]
        increasing = len(numeric_timestamps) == len(timestamps) and all(
            before < after
            for before, after in zip(numeric_timestamps, numeric_timestamps[1:])
        )

        session_id = session.get("sessionId", path.stem)
        image_width = session.get("imageWidth")
        image_height = session.get("imageHeight")
        session_rows.append(
            {
                "split": split,
                "session_id": session_id,
                "frames": len(frames),
                "timestamps_increasing": increasing,
                "image_size": (
                    f"{image_width}x{image_height}"
                    if image_width and image_height
                    else "missing"
                ),
                "duration_s": (
                    (numeric_timestamps[-1] - numeric_timestamps[0]) / 1000
                    if len(numeric_timestamps) > 1
                    else 0
                ),
            }
        )

        for frame in frames:
            landmarks = frame.get("landmarks")
            landmark_count = len(landmarks) if isinstance(landmarks, list) else 0
            frame_rows.append(
                {
                    "split": split,
                    "session_id": session_id,
                    "timestamp_ms": frame.get("timestampMs"),
                    "label": frame.get("label"),
                    "landmark_count": landmark_count,
                    "pose_missing": landmark_count == 0,
                }
            )

    return pd.DataFrame(frame_rows), pd.DataFrame(session_rows)


def inspect(data_dir: Path, manifest_path: Path) -> None:
    assignments = load_manifest(manifest_path)
    frames, sessions = load_frame_table(data_dir, assignments)

    print("Sessions")
    print(sessions.to_string(index=False, formatters={"duration_s": "{:.1f}".format}))
    print("\nFrames by split and label (including unlabelled)")
    labels = frames["label"].fillna("<unlabelled>")
    print(
        frames.assign(label=labels)
        .groupby(["split", "label"], dropna=False)
        .size()
        .rename("frames")
        .to_string()
    )
    print("\nPose tracking by split and label")
    print(
        frames.assign(label=labels)
        .groupby(["split", "label"], dropna=False)
        .agg(frames=("pose_missing", "size"), pose_missing=("pose_missing", "sum"))
        .to_string()
    )
    print("\nUnlabelled frames:", int(frames["label"].isna().sum()))
    print("Frames with no detected landmarks:", int(frames["pose_missing"].sum()))


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Inspect label coverage and pose tracking in local session JSONs."
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        required=True,
        help="Folder containing the JSON session files (for example ~/Desktop/test-data).",
    )
    parser.add_argument(
        "--split-file",
        type=Path,
        default=Path(__file__).with_name("pilot-session-split.json"),
    )
    args = parser.parse_args()
    inspect(args.data_dir.expanduser(), args.split_file)


if __name__ == "__main__":
    main()
