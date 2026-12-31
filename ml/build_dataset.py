import json
from pathlib import Path
from features import build_feature_rows
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.utils.class_weight import compute_sample_weight

def load_assignments(manifest_path):
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assignments = []

    for split in ("train", "validation"):
        for filename in manifest[split]:
            assignments.append((split, filename))

    return assignments

def build_rows(data_dir, manifest_path):
    all_rows = []

    for split, filename in load_assignments(manifest_path):
        session_path = data_dir / filename
        if not session_path.exists():
            # Keep newly collected hard-negative sessions in their own local folder.
            session_path = data_dir.parent / "incorrect_reps" / filename
        session = json.loads(session_path.read_text(encoding="utf-8"))
        session_rows = build_feature_rows(session, split, windowms=500)
        # Transition labels are retained in the recording but excluded from
        # this initial three-class exercise classifier.
        all_rows.extend(row for row in session_rows if row["label"] != "transition")

    return all_rows

def build_table(data_dir, manifest_path):
    rows = build_rows(data_dir, manifest_path)
    table = pd.DataFrame(rows)

    return table

table = build_table(
    Path.home() / "Desktop/test-data",
    Path(__file__).resolve().with_name("pilot-session-split.json"),
)
feature_columns = [
    "elbow_angle",
    "knee_angle",
    "elbow_change",
    "knee_change",
    "torso_angle",
    "shoulder_vertical_change",
    "hip_chain_motion",
    "hip_angle_change",
]

train_rows = table[table["split"] == "train"]
validation_rows = table[table["split"] == "validation"]

X_train = train_rows[feature_columns]
y_train = train_rows["label"]

X_validation = validation_rows[feature_columns]
y_validation = validation_rows["label"]

print("Train:", X_train.shape, y_train.shape)
print("Validation:", X_validation.shape, y_validation.shape)
print(y_train.value_counts())
print(y_validation.value_counts())

change_columns = ["elbow_change", "knee_change"]
print("Median angle changes by split and label:")
print(
    table.groupby(["split", "label"])[change_columns]
    .median()
    .round(1)
    .to_string()
)

absolute_changes = table.copy()
absolute_changes[change_columns] = absolute_changes[change_columns].abs()
print("Median absolute angle changes by split and label:")
print(
    absolute_changes.groupby(["split", "label"])[change_columns]
    .median()
    .round(1)
    .to_string()
)

# Algorithm that builds a forest of many decision trees,
# each of which randomness is introduced via:
#   1) bootstrap aggregating(bagging)
#   2) feature subsampling
# Each decision tree makes its own prediction and the majority prediction is the output.

model = RandomForestClassifier(
    n_estimators=100,
    class_weight="balanced",
    random_state=42,
)

model.fit(X_train, y_train)
print("Classes:", model.classes_)
print("First five validation predictions:", model.predict(X_validation.iloc[:5]))

importance_pairs = zip(feature_columns, model.feature_importances_)
for name, score in sorted(importance_pairs, key=lambda pair: pair[1], reverse=True):
    print(f"{name}: {score:.3f}")

validation_predictions = model.predict(X_validation)
print("Confusion matrix (rows=true, columns=predicted):")
print(confusion_matrix(y_validation, validation_predictions, labels=model.classes_))

print(classification_report(
    y_validation,
    validation_predictions,
    labels=model.classes_,
    zero_division=0,
))

validation_results = validation_rows.copy()
validation_results["predicted"] = validation_predictions

print(
    validation_results
    .groupby(["label", "predicted"])[feature_columns]
    .median()
    .round(1)
    .to_string()
)

baseline = DummyClassifier(strategy="most_frequent")
baseline.fit(X_train, y_train)
baseline_predictions = baseline.predict(X_validation)

print("Baseline accuracy:",
      accuracy_score(y_validation, baseline_predictions))
print("Baseline macro F1:",
      f1_score(y_validation, baseline_predictions, average="macro"))

logistic_model = make_pipeline(
    StandardScaler(),
    LogisticRegression(class_weight="balanced")
)
logistic_model.fit(X_train, y_train)
logistic_predictions = logistic_model.predict(X_validation)

print("Logistic Regression accuracy:",
      accuracy_score(y_validation, logistic_predictions))
print("Logistic Regression macro F1:",
      f1_score(y_validation, logistic_predictions, average="macro"))
print(classification_report(
    y_validation,
    logistic_predictions,
    zero_division=0,
))
print(confusion_matrix(
    y_validation,
    logistic_predictions,
    labels=model.classes_,
))

# GradientBoostingClassifier refers to gradient boosting trees.
# Compared to random forest trees, gradient boosting trains trees in sequence. Each new
# tree tries to correct errors made by the earlier ones. It does not require feature scaling, but
# struggles with small, session-sensitive data.
boost_model = GradientBoostingClassifier(random_state=42)
sample_weights = compute_sample_weight("balanced", y_train)

boost_model.fit(X_train, y_train, sample_weight=sample_weights)
boost_predictions = boost_model.predict(X_validation)

probabilities = boost_model.predict_proba(X_validation)
confidence = pd.DataFrame(
    probabilities,
    columns=boost_model.classes_,
    index=X_validation.index,
).max(axis=1)

validation_confidence = pd.DataFrame({
    "true": y_validation,
    "predicted": boost_predictions,
    "confidence": confidence,
    "correct": y_validation == boost_predictions,
})

print("First 10 validation predictions with confidence:")
print(validation_confidence.head(10).round(3).to_string())

print("Confidence summary by correctness:")
print(
    validation_confidence.groupby("correct")["confidence"]
    .agg(["count", "min", "median", "max"])
    .round(3)
    .to_string()
)

print("Confidence summary by true and predicted class:")
print(
    validation_confidence
    .groupby(["true", "predicted"])["confidence"]
    .agg(["count", "min", "median", "max"])
    .round(3)
    .to_string()
)

print("Threshold tradeoff:")
for threshold in (0.80, 0.90, 0.95):
    accepted = validation_confidence[
        validation_confidence["confidence"] >= threshold
    ]
    idle_false_switches = (
        (accepted["true"] == "idle")
        & (accepted["predicted"] != "idle")
    ).sum()
    correct_exercise_predictions = (
        accepted["true"].isin(["pushup", "squat"])
        & (accepted["true"] == accepted["predicted"])
    ).sum()
    rejected = len(validation_confidence) - len(accepted)
    print(
        f"threshold={threshold:.2f}: "
        f"idle false switches={idle_false_switches}, "
        f"correct exercise predictions kept={correct_exercise_predictions}, "
        f"rows rejected={rejected}"
    )

print("Gradient Boosting accuracy:",
      accuracy_score(y_validation, boost_predictions))
print(classification_report(
    y_validation,
    boost_predictions,
    zero_division=0,
))
print(confusion_matrix(
    y_validation,
    boost_predictions,
    labels=model.classes_,
))

timeline = validation_rows[
    ["timestamp_ms", "label", "elbow_angle", "knee_angle"]
].copy()
timeline["predicted"] = boost_predictions
timeline["confidence"] = confidence
timeline["correct"] = y_validation == boost_predictions
timeline["seconds"] = (
    timeline["timestamp_ms"] - timeline["timestamp_ms"].min()
) / 1000

label_colors = {
    "idle": "#8c8c8c",
    "pushup": "#2f80ed",
    "squat": "#27ae60",
    "other": "#9b51e0",
}

figure, (label_axis, confidence_axis) = plt.subplots(
    2, 1, figsize=(14, 5), sharex=True,
    gridspec_kw={"height_ratios": [1, 1.2]},
)

for label, color in label_colors.items():
    true_mask = timeline["label"] == label
    predicted_mask = timeline["predicted"] == label
    label_axis.scatter(
        timeline.loc[true_mask, "seconds"],
        [1] * true_mask.sum(),
        color=color,
        marker="s",
        s=18,
    )
    label_axis.scatter(
        timeline.loc[predicted_mask, "seconds"],
        [0] * predicted_mask.sum(),
        color=color,
        marker="s",
        s=18,
    )

label_axis.set_yticks([0, 1], ["Predicted", "True label"])
label_axis.set_ylim(-0.5, 1.5)
label_axis.set_title("Validation session: labels and model predictions")
label_axis.legend(
    handles=[Patch(color=color, label=label) for label, color in label_colors.items()],
    loc="upper right",
    ncols=3,
)
label_axis.grid(axis="x", alpha=0.2)

confidence_axis.scatter(
    timeline["seconds"],
    timeline["confidence"],
    color="#34495e",
    s=10,
    alpha=0.75,
)
confidence_axis.scatter(
    timeline.loc[~timeline["correct"], "seconds"],
    timeline.loc[~timeline["correct"], "confidence"],
    color="#d64545",
    marker="x",
    s=24,
    label="Incorrect prediction",
)
confidence_axis.axhline(0.90, color="#f2994a", linestyle="--", label="0.90 candidate")
confidence_axis.set_ylim(0, 1.02)
confidence_axis.set_ylabel("Top class score")
confidence_axis.set_xlabel("Seconds since first usable feature row")
confidence_axis.legend(loc="lower right")
confidence_axis.grid(alpha=0.2)

figure.tight_layout()
plot_path = Path(__file__).resolve().with_name("validation-timeline.png")
figure.savefig(plot_path, dpi=160, bbox_inches="tight")
plt.close(figure)
print("Validation timeline plot:", plot_path)

validation_manifest = json.loads(
    Path(__file__).resolve().with_name("pilot-session-split.json")
    .read_text(encoding="utf-8")
)
validation_session_path = Path.home() / "Desktop/test-data" / validation_manifest["validation"][0]
validation_session = json.loads(validation_session_path.read_text(encoding="utf-8"))
transition_start_ms = next(
    frame["timestampMs"]
    for frame in validation_session["frames"]
    if frame["label"] == "transition"
)
transition_end_ms = next(
    frame["timestampMs"]
    for frame in validation_session["frames"]
    if frame["label"] == "squat"
)
idle_buffer_start_ms = transition_start_ms - 5000
raw_buffer_frame_count = sum(
    idle_buffer_start_ms <= frame["timestampMs"] < transition_start_ms
    for frame in validation_session["frames"]
)
focus_start_ms = transition_start_ms - 10000
focus_end_ms = transition_end_ms + 10000
focus = timeline[
    timeline["timestamp_ms"].between(focus_start_ms, focus_end_ms)
].copy()
focus["session_seconds"] = focus["timestamp_ms"] / 1000

focus_figure, (feature_axis, class_axis) = plt.subplots(
    2, 1, figsize=(12, 6), sharex=True,
    gridspec_kw={"height_ratios": [2, 1]},
)
feature_axis.scatter(
    focus["session_seconds"], focus["elbow_angle"],
    color="#2f80ed", label="Elbow angle",
    s=18,
)
feature_axis.scatter(
    focus["session_seconds"], focus["knee_angle"],
    color="#27ae60", label="Knee angle",
    s=18,
)
feature_axis.axvspan(
    idle_buffer_start_ms / 1000,
    transition_start_ms / 1000,
    color="#f2c94c", alpha=0.22,
    label="Relabeled idle buffer",
)
feature_axis.axvspan(
    transition_start_ms / 1000,
    transition_end_ms / 1000,
    color="#eb5757", alpha=0.12,
    label="Excluded transition",
)
feature_axis.axvline(transition_end_ms / 1000, color="#555", linestyle="--")
feature_axis.set_ylabel("Angle (degrees)")
feature_axis.set_title("Movement features around push-up → idle → squat")
feature_axis.legend(ncols=3, loc="best")
feature_axis.grid(alpha=0.2)

for row_y, column, title in ((1, "label", "True label"), (0, "predicted", "Prediction")):
    for label, color in label_colors.items():
        mask = focus[column] == label
        class_axis.scatter(
            focus.loc[mask, "session_seconds"],
            [row_y] * mask.sum(),
            color=color,
            marker="s",
            s=22,
        )
class_axis.axvspan(
    idle_buffer_start_ms / 1000,
    transition_start_ms / 1000,
    color="#f2c94c", alpha=0.22,
)
class_axis.axvspan(
    transition_start_ms / 1000,
    transition_end_ms / 1000,
    color="#eb5757", alpha=0.12,
)
class_axis.axvline(transition_end_ms / 1000, color="#555", linestyle="--")
class_axis.set_yticks([0, 1], ["Predicted", "True label"])
class_axis.set_ylim(-0.5, 1.5)
class_axis.set_xlabel("Seconds into validation session")
class_axis.grid(axis="x", alpha=0.2)
focus_figure.tight_layout()
focus_path = Path(__file__).resolve().with_name("transition-feature-window.png")
focus_figure.savefig(focus_path, dpi=160, bbox_inches="tight")
plt.close(focus_figure)
print("Transition feature plot:", focus_path)
buffer_rows = validation_rows[
    validation_rows["timestamp_ms"].between(idle_buffer_start_ms, transition_start_ms, inclusive="left")
]
print(
    "Usable feature rows in five-second idle buffer:",
    f"{len(buffer_rows)} of {raw_buffer_frame_count} raw frames",
)
first_squat_feature_ms = int(
    validation_rows.loc[validation_rows["label"] == "squat", "timestamp_ms"].min()
)
print(
    "Delay from squat label onset to first usable squat feature:",
    f"{(first_squat_feature_ms - transition_end_ms) / 1000:.2f} seconds",
)

validation_results = validation_rows[
    [
        "session_id",
        "timestamp_ms",
        "label",
        "hip_chain_motion",
        "hip_angle_change",
        "shoulder_vertical_change",
    ]
].copy()
validation_results["predicted"] = boost_predictions

# Times are milliseconds within each session.
fake_squat_spans = [
    ("94145f3b-65a7-471a-b8d3-841ea662c079", 1999, 17904),
    ("ad9d745b-5fc8-4e79-8840-4e3edc5ec200", 1205, 16826),
]

fake_squat_mask = pd.Series(False, index=validation_results.index)
for session_id, start_ms, end_ms in fake_squat_spans:
    fake_squat_mask |= (
        validation_results["session_id"].eq(session_id)
        & validation_results["timestamp_ms"].between(start_ms, end_ms)
    )

fake_squat_results = validation_results.loc[fake_squat_mask]

print("Fake-squat prediction counts:")
print(fake_squat_results["predicted"].value_counts())

squat_mistakes = fake_squat_results[
    fake_squat_results["predicted"].eq("squat")
]
print("Fake-squat windows predicted as squat:")
print(
    squat_mistakes[
        ["timestamp_ms", "hip_chain_motion", "hip_angle_change",
         "shoulder_vertical_change"]
    ].to_string(index=False)
)
