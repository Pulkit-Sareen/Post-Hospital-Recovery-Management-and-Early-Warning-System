"""Map check-in payloads to model feature vectors."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd

SURGERY_TYPES = ["Appendectomy", "C-Section", "CABG", "Knee Replacement"]

TREND_METRICS = [
    "pain",
    "mobility",
    "exercise_adherence",
    "sleep_hours",
    "fatigue",
]

MEDS_MAP = {"Yes": 100.0, "Partially": 50.0, "No": 0.0, "Not applicable": 100.0}
EXERCISE_MAP = {
    "Completed": 100.0,
    "Partially": 50.0,
    "Not completed": 0.0,
    "Not applicable": 100.0,
}
SLEEP_MAP = {
    "Very Poor": 4.0,
    "Poor": 5.0,
    "Average": 6.0,
    "Good": 7.0,
    "Very Good": 8.0,
}
SWELLING_MAP = {"None": 0.0, "Mild": 1.0, "Moderate": 2.0, "Severe": 3.0}
EXERCISE_SPECIFIC_MAP = {
    "None": 0.0,
    "Mild": 25.0,
    "Moderate": 50.0,
    "Severe": 75.0,
    "Completed": 100.0,
    "Partially": 50.0,
    "Not completed": 0.0,
}


def _safe_float(value: Any, default: float = 0.0) -> float:
    try:
        if value is None or value == "":
            return default
        return float(value)
    except (TypeError, ValueError):
        return default


def map_checkin_to_metrics(payload: dict[str, Any]) -> dict[str, float]:
    """Convert frontend check-in answers into model-aligned daily metrics."""
    specific = payload.get("specific_values") or {}

    pain = _safe_float(payload.get("pain"), 0.0)
    if "Pain Level" in specific:
        pain_level = _safe_float(specific.get("Pain Level"))
        if pain_level > 10:
            pain = pain_level / 10.0
        else:
            pain = pain_level

    mobility = _safe_float(specific.get("Mobility"), 50.0)
    if mobility <= 10:
        mobility *= 10.0

    exercise_adherence = EXERCISE_MAP.get(payload.get("exercises_done", ""), 50.0)
    if "Exercise / Physiotherapy" in specific:
        exercise_adherence = max(
            exercise_adherence,
            EXERCISE_SPECIFIC_MAP.get(specific["Exercise / Physiotherapy"], exercise_adherence),
        )

    sleep_hours = SLEEP_MAP.get(payload.get("sleep", ""), 6.0)
    medication_adherence = MEDS_MAP.get(payload.get("meds_taken", ""), 50.0)

    energy = _safe_float(payload.get("energy"), 5.0)
    fatigue = 10.0 - energy
    if "Fatigue" in specific:
        fatigue = _safe_float(specific.get("Fatigue"), fatigue)

    return {
        "recovery_day": _safe_float(payload.get("recovery_day"), 1.0),
        "pain": pain,
        "mobility": mobility,
        "exercise_adherence": exercise_adherence,
        "sleep_hours": sleep_hours,
        "fatigue": fatigue,
        "medication_adherence": medication_adherence,
    }


def compute_change_and_trend(
    current: dict[str, float], history: list[dict[str, float]]
) -> dict[str, float]:
    """Compute day-over-day change and 3-day rolling trend features."""
    features = dict(current)

    if not history:
        for metric in TREND_METRICS:
            features[f"{metric}_change"] = 0.0
            features[f"{metric}_trend_3d"] = 0.0
        return features

    previous = history[-1]
    recent = history[-2:] + [current]

    for metric in TREND_METRICS:
        features[f"{metric}_change"] = current[metric] - previous.get(metric, current[metric])

        if len(recent) >= 2:
            first = recent[0].get(metric, current[metric])
            last = recent[-1].get(metric, current[metric])
            features[f"{metric}_trend_3d"] = (last - first) / max(len(recent) - 1, 1)
        else:
            features[f"{metric}_trend_3d"] = features[f"{metric}_change"]

    return features


def build_feature_row(
    metrics: dict[str, float],
    surgery_type: str,
    ohe,
    feature_columns: list[str],
) -> pd.DataFrame:
    """Build a single-row dataframe aligned to model feature columns."""
    if surgery_type not in SURGERY_TYPES:
        surgery_type = "Knee Replacement"

    row = {col: metrics.get(col, 0.0) for col in feature_columns if not col.startswith("surgery_type_")}

    surgery_encoded = ohe.transform([[surgery_type]])
    surgery_cols = ohe.get_feature_names_out(["surgery_type"])
    for idx, col in enumerate(surgery_cols):
        row[col] = float(surgery_encoded[0][idx])

    return pd.DataFrame([row])[feature_columns]


def fever_alert_celsius(temperature: float | None, threshold: float = 38.0) -> bool:
    """Return True when body temperature exceeds fever threshold (~100.4°F)."""
    if temperature is None:
        return False
    return float(temperature) > threshold
