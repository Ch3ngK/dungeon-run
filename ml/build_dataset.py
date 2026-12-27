import json
from pathlib import Path
from features import build_feature_rows
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, f1_score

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
        session = json.loads(session_path.read_text(encoding="utf-8"))
        session_rows = build_feature_rows(session, split)
        all_rows.extend(session_rows)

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
    "knee_change"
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
