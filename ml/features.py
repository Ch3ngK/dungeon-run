import math


Point = tuple[float, float] | list[float]

type feature_vector = tuple[
    float | None,  # elbow_angle
    float | None,  # knee_angle
    float | None,  # elbow_change
    float | None,  # knee_change
    float | None,  # torso_angle
    float | None,  # shoulder_vertical_change
    float | None,  # hip_chain_motion
    float | None,  # hip_angle_change
]

SIDE_INDICES = {
    "left": (11, 13, 15, 23, 25, 27),
    "right": (12, 14, 16, 24, 26, 28),
}

ELBOW_SIDE_INDICES = {
    "left": (11, 13, 15),
    "right": (12, 14, 16),
}

KNEE_SIDE_INDICES = {
    "left": (23, 25, 27),
    "right": (24, 26, 28),
}

TORSO_SIDE_INDICES = {
    "left": (11, 23), # left shoulder, left hip
    "right": (12, 24) # right shoulder, right hip
}

def angle_deg(
    a: Point | None,
    b: Point | None,
    c: Point | None,
    image_width: int,
    image_height: int,
) -> float | None:
    """Used to calculate the angle between three points in degrees. 
    The points are expected to be in normalized coordinates (0-1)."""

    if a is None or b is None or c is None:
        return None

    if not all(
        isinstance(point, (list, tuple)) and len(point) == 2
        for point in (a, b, c)
    ):
        raise ValueError("All points must be tuples or lists of length 2.")

    # Convert normalized coordinates to pixel coordinates
    a_px = (a[0] * image_width, a[1] * image_height)
    b_px = (b[0] * image_width, b[1] * image_height)
    c_px = (c[0] * image_width, c[1] * image_height)

    # Calculate the vectors
    ab = (a_px[0] - b_px[0], a_px[1] - b_px[1])
    bc = (c_px[0] - b_px[0], c_px[1] - b_px[1])

    # Calculate the dot product and magnitudes
    dot_product = ab[0] * bc[0] + ab[1] * bc[1]
    magnitude_ab = (ab[0] ** 2 + ab[1] ** 2) ** 0.5
    magnitude_bc = (bc[0] ** 2 + bc[1] ** 2) ** 0.5

    if magnitude_ab == 0 or magnitude_bc == 0:
        return None

    # Calculate the angle in radians and then convert to degrees
    cosine = max(-1.0, min(1.0, dot_product / (magnitude_ab * magnitude_bc)))
    angle_rad = math.acos(cosine)
    angle_deg = math.degrees(angle_rad)

    return angle_deg

def nearest_start_frame(frames, end_index, window_ms=500):
    end_frame = frames[end_index]
    target_time = end_frame["timestampMs"] - window_ms

    if target_time < frames[0]["timestampMs"]:
        return None

    earlier_frames = frames[:end_index]
    return min(
            earlier_frames,
            key=lambda frame: abs(frame["timestampMs"] - target_time)
    )

def point_xy(landmark):
    if landmark is None:
        return None
    x = landmark["x"]
    y = landmark["y"]

    if not (0 <= x <= 1 and 0 <= y <= 1):
        return None

    return (landmark["x"], landmark["y"])


def has_visible_landmarks(frame, indices=(11, 13, 15, 23, 25, 27)):
    landmarks = frame.get("landmarks")
    if not isinstance(landmarks, list) or len(landmarks) <= max(indices):
        return False

    for index in indices:
        landmark = landmarks[index]
        visibility = landmark.get("visibility") if isinstance(landmark, dict) else None
        if not isinstance(visibility, (int, float)) or visibility <= 0.5:
            return False

    return True

def average_visibility(frame, indices):
    if not has_visible_landmarks(frame, indices):
        return None

    values = [
        frame["landmarks"][index]["visibility"]
        for index in indices
    ]

    return sum(values) / len(values)


def choose_side_indices(start_frame, end_frame, side_mapping):
    side_scores = {}
    for indices in side_mapping.values():
        start_visibility = average_visibility(start_frame, indices)
        end_visibility = average_visibility(end_frame, indices)
        if start_visibility is not None and end_visibility is not None:
            side_scores[indices] = (start_visibility + end_visibility) / 2

    if not side_scores:
        return None

    return max(side_scores, key=side_scores.get)

def torso_inclination_deg(shoulder, hip, image_width, image_height):
    if shoulder is None or hip is None:
        return None

    shoulderScaled_x = shoulder[0] * image_width
    shoulderScaled_y = shoulder[1] * image_height
    hipScaled_x = hip[0] * image_width
    hipScaled_y = hip[1] * image_height

    horDist = abs(shoulderScaled_x - hipScaled_x)
    vertDist = abs(shoulderScaled_y - hipScaled_y)
    if horDist == 0 and vertDist == 0:
        return None
    return math.degrees(math.atan2(vertDist, horDist))

def build_feature_vector(session, end_index, window_ms) -> feature_vector | None:
    frames = session["frames"]
    image_width = session["imageWidth"]
    image_height = session["imageHeight"]
    start_frame = nearest_start_frame(frames, end_index, window_ms)
    end_frame = frames[end_index]
    if start_frame is None:
        return None

    if (
        start_frame["label"] is None
        or end_frame["label"] is None
        or start_frame["label"] != end_frame["label"]
    ):
        return None

    elbow_indices = choose_side_indices(
        start_frame, end_frame, ELBOW_SIDE_INDICES)

    if elbow_indices is None:
        return None

    (
        shoulder_index,
        elbow_index,
        wrist_index
    ) = elbow_indices

    knee_indices = choose_side_indices(
        start_frame, end_frame, KNEE_SIDE_INDICES)

    if knee_indices is None:
        return None

    (
        hip_index,
        knee_index,
        ankle_index,
    ) = knee_indices

    # Keep the hip angle on the same side as the selected hip and knee.
    hip_shoulder_index = 11 if hip_index == 23 else 12
    hip_angle_indices = (hip_shoulder_index, hip_index, knee_index)
    if (
        not has_visible_landmarks(start_frame, hip_angle_indices)
        or not has_visible_landmarks(end_frame, hip_angle_indices)
    ):
        return None

    elbow_angle = angle_deg(
        point_xy(start_frame["landmarks"][shoulder_index]),
        point_xy(start_frame["landmarks"][elbow_index]),
        point_xy(start_frame["landmarks"][wrist_index]),
        image_width,
        image_height
    )

    knee_angle = angle_deg(
        point_xy(start_frame["landmarks"][hip_index]),
        point_xy(start_frame["landmarks"][knee_index]),
        point_xy(start_frame["landmarks"][ankle_index]),
        image_width,
        image_height
    )
    end_elbow_angle = angle_deg(
        point_xy(end_frame["landmarks"][shoulder_index]),
        point_xy(end_frame["landmarks"][elbow_index]),
        point_xy(end_frame["landmarks"][wrist_index]),
        image_width,
        image_height
    )

    end_knee_angle = angle_deg(
        point_xy(end_frame["landmarks"][hip_index]),
        point_xy(end_frame["landmarks"][knee_index]),
        point_xy(end_frame["landmarks"][ankle_index]),
        image_width,
        image_height
    )

    torso_indices = choose_side_indices(
        start_frame, end_frame, TORSO_SIDE_INDICES
    )
    if torso_indices is None:
        return None
    torso_shoulder_index, torso_hip_index = torso_indices

    torso_angle = torso_inclination_deg(
        point_xy(end_frame["landmarks"][torso_shoulder_index]),
        point_xy(end_frame["landmarks"][torso_hip_index]),
        image_width,
        image_height
    )
    start_shoulder = point_xy(start_frame["landmarks"][torso_shoulder_index])
    start_torso_hip = point_xy(start_frame["landmarks"][torso_hip_index])
    start_knee = point_xy(start_frame["landmarks"][knee_index])
    start_ankle = point_xy(start_frame["landmarks"][ankle_index])
    start_chain_hip = point_xy(start_frame["landmarks"][hip_index])
    end_shoulder = point_xy(end_frame["landmarks"][torso_shoulder_index])
    end_torso_hip = point_xy(end_frame["landmarks"][torso_hip_index])
    end_knee = point_xy(end_frame["landmarks"][knee_index])
    end_ankle = point_xy(end_frame["landmarks"][ankle_index])
    end_chain_hip = point_xy(end_frame["landmarks"][hip_index])

    if any(point is None for point in (
        start_shoulder, start_torso_hip, start_knee, start_ankle, start_chain_hip, 
        end_shoulder, end_torso_hip, end_knee, end_ankle, end_chain_hip
    )):
        return None
    
    shoulder_to_hip_x_start = (start_shoulder[0] - start_torso_hip[0])
    
    shoulder_to_hip_y_start = (start_shoulder[1] - start_torso_hip[1])
    
    shoulder_to_hip_dist_start = math.hypot(
                                    shoulder_to_hip_x_start * image_width,
                                    shoulder_to_hip_y_start * image_height,
                                )
    
    shoulder_to_hip_x_end = (end_shoulder[0] - end_torso_hip[0])
    
    shoulder_to_hip_y_end = (end_shoulder[1] - end_torso_hip[1])

    shoulder_to_hip_dist_end = math.hypot(
                                    shoulder_to_hip_x_end * image_width,
                                    shoulder_to_hip_y_end * image_height,
                                )
    
    average_shoulder_hip_dist = (shoulder_to_hip_dist_start + shoulder_to_hip_dist_end) / 2

    if average_shoulder_hip_dist == 0:
        return None 

    shoulder_vertical_change = ((end_shoulder[1]
                                 - start_shoulder[1]) * image_height) / average_shoulder_hip_dist

    hip_dist = math.hypot((end_chain_hip[0] - start_chain_hip[0]) * image_width,
                            (end_chain_hip[1] - start_chain_hip[1]) * image_height)
    
    knee_dist = math.hypot((end_knee[0] - start_knee[0]) * image_width,
                                (end_knee[1] - start_knee[1]) * image_height)
    
    ankle_dist = math.hypot((end_ankle[0] - start_ankle[0]) * image_width,
                                (end_ankle[1] - start_ankle[1]) * image_height)

    hip_chain_motion = (hip_dist + knee_dist + ankle_dist) / (3 * average_shoulder_hip_dist)

    if any(angle is None for angle in (elbow_angle, knee_angle, end_elbow_angle, end_knee_angle, torso_angle)):
        return None

    elbow_change = end_elbow_angle - elbow_angle
    knee_change = end_knee_angle - knee_angle

    start_hip_angle = angle_deg(
        point_xy(start_frame["landmarks"][hip_shoulder_index]),
        point_xy(start_frame["landmarks"][hip_index]),
        point_xy(start_frame["landmarks"][knee_index]),
        image_width,
        image_height,
    )

    end_hip_angle = angle_deg(
        point_xy(end_frame["landmarks"][hip_shoulder_index]),
        point_xy(end_frame["landmarks"][hip_index]),
        point_xy(end_frame["landmarks"][knee_index]),
        image_width,
        image_height,
    )

    if start_hip_angle is None or end_hip_angle is None:
        return None

    hip_angle_change = end_hip_angle - start_hip_angle

    return (elbow_angle, knee_angle, elbow_change, knee_change, torso_angle, shoulder_vertical_change, hip_chain_motion, hip_angle_change)

def build_feature_rows(session, split, windowms):
    rows = []
    for end_index, frame in enumerate(session["frames"]):
        if frame["label"] is None:
            continue

        feature_vector = build_feature_vector(session, end_index, windowms)
        if feature_vector is None:
            continue

        (elbow_angle, knee_angle, 
        elbow_change, knee_change, 
        torso_angle, shoulder_vertical_change, 
        hip_chain_motion, hip_angle_change) = feature_vector

        rows.append(
            {
                "session_id": session["sessionId"],
                "timestamp_ms": frame["timestampMs"],
                "frame_index": end_index,
                "split": split,
                "label": frame["label"],
                "elbow_angle": elbow_angle,
                "knee_angle": knee_angle,
                "elbow_change": elbow_change,
                "knee_change": knee_change,
                "torso_angle": torso_angle,
                "shoulder_vertical_change": shoulder_vertical_change,
                "hip_chain_motion": hip_chain_motion,
                "hip_angle_change": hip_angle_change
            }
        )

    return rows
