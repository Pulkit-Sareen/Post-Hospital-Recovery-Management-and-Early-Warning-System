"""Train the recovery trajectory model and save inference artifacts."""

from __future__ import annotations

import json
import pickle
from pathlib import Path

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler

ROOT = Path(__file__).resolve().parent
ARTIFACTS_DIR = ROOT / "artifacts"
MODEL_DIR = ROOT.parent / "model"

DATASET_CANDIDATES = [
    MODEL_DIR / "synthetic_recovery_dataset (1).csv",
    MODEL_DIR / "synthetic_recovery_dataset.csv",
]


def resolve_dataset() -> Path:
    for path in DATASET_CANDIDATES:
        if path.exists():
            return path
    raise FileNotFoundError("Could not find synthetic recovery dataset in model/")


def train_and_save() -> None:
    dataset_path = resolve_dataset()
    df = pd.read_csv(dataset_path)

    df.drop(["patient_id"], axis=1, inplace=True)

    ohe = OneHotEncoder(sparse_output=False, handle_unknown="ignore")
    surgery_ohe = ohe.fit_transform(df[["surgery_type"]])
    surgery_cols = ohe.get_feature_names_out(["surgery_type"])
    df_ohe = pd.DataFrame(surgery_ohe, columns=surgery_cols)

    df = pd.concat([df.drop(["surgery_type"], axis=1), df_ohe], axis=1)
    df.drop(["surgery_encoded"], axis=1, inplace=True)

    x = df.loc[:, df.columns != "trajectory"]
    y = df["trajectory"]

    feature_columns = list(x.columns)

    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=0.2, random_state=42
    )
    x_train, x_val, y_train, y_val = train_test_split(
        x_train, y_train, test_size=0.25, random_state=42
    )

    label_encoder = LabelEncoder()
    y_train_enc = label_encoder.fit_transform(y_train)
    y_val_enc = label_encoder.transform(y_val)

    scaler = StandardScaler()
    x_train_scaled = scaler.fit_transform(x_train)
    x_val_scaled = scaler.transform(x_val)

    best_rf = RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_leaf=3,
        max_features="sqrt",
        bootstrap=False,
        class_weight={0: 1, 1: 1, 2: 4},
        random_state=42,
    )
    best_rf.fit(x_train_scaled, y_train_enc)

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    with open(ARTIFACTS_DIR / "best_rf.pkl", "wb") as f:
        pickle.dump(best_rf, f)
    with open(ARTIFACTS_DIR / "scaler.pkl", "wb") as f:
        pickle.dump(scaler, f)
    with open(ARTIFACTS_DIR / "label_encoder.pkl", "wb") as f:
        pickle.dump(label_encoder, f)
    with open(ARTIFACTS_DIR / "ohe.pkl", "wb") as f:
        pickle.dump(ohe, f)

    with open(ARTIFACTS_DIR / "feature_columns.json", "w", encoding="utf-8") as f:
        json.dump(feature_columns, f, indent=2)

    val_score = best_rf.score(x_val_scaled, y_val_enc)
    print(f"Validation accuracy: {val_score:.4f}")
    print(f"Artifacts saved to {ARTIFACTS_DIR}")


if __name__ == "__main__":
    train_and_save()
