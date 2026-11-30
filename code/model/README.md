# RecoverCare — ML Recovery Intelligence Model

Machine Learning pipeline for post-operative patient recovery trajectory prediction and early complication detection.

## Overview

The RecoverCare ML model predicts whether a recovering post-surgery patient is on a **Normal**, **Delayed**, or **Concerning** trajectory based on daily reported recovery metrics, trend features, and procedure type.

## Dataset

- **Raw Data**: `synthetic_recovery_dataset (1).csv` (~50,000 synthetic patient daily recovery records).
- **Procedures Covered**:
  - Appendectomy
  - C-Section
  - CABG (Coronary Artery Bypass Graft)
  - Knee Replacement
- **Features Tracked**:
  - `pain` (0–10 numeric score)
  - `mobility` (Range of Motion degrees / mobility score 0–100)
  - `exercise_adherence` (Percentage / completion status 0–100)
  - `sleep_hours` (Equivalent hours based on quality 4–8)
  - `fatigue` (0–10 fatigue index)
  - `medication_adherence` (Percentage 0–100)
  - `recovery_day` (Integer day post-operation)
  - Day-over-day changes (`*_change`)
  - 3-day rolling trends (`*_trend_3d`)
  - Surgery type (one-hot encoded)
- **Target Variable**: `trajectory` (`Normal`, `Delayed`, `Concerning`).

## Pipeline & Architecture

1. **Preprocessing (`backend/preprocessing.py`)**:
   - Numeric standardization and mapping from discrete check-in questions.
   - Day-over-day delta computation against rolling patient history.
   - 3-day rolling trend estimation.
   - One-hot encoding for `surgery_type`.
   - Standard scaling using `StandardScaler`.

2. **Model Architecture**:
   - Algorithm: **Random Forest Classifier** (`RandomForestClassifier`)
   - `n_estimators`: 300
   - `min_samples_leaf`: 3
   - `max_features`: `"sqrt"`
   - `bootstrap`: `False`
   - `class_weight`: `{0: 1, 1: 1, 2: 4}` (heavily penalizes false negatives on concerning outcomes)
   - Random state: 42

3. **Artifacts Export (`backend/artifacts/`)**:
   - `best_rf.pkl`: Serialized scikit-learn Random Forest model.
   - `scaler.pkl`: Serialized `StandardScaler` fitted on training features.
   - `label_encoder.pkl`: Serialized `LabelEncoder` for target classes.
   - `ohe.pkl`: Serialized `OneHotEncoder` for `surgery_type`.
   - `feature_columns.json`: Ordered list of expected input columns.

## Notebook Exploration

`model.ipynb` contains the full exploratory data analysis (EDA), data cleaning steps, baseline comparisons, cross-validation runs, and hyperparameter tuning experiments that led to the final production model.

## Retraining

To retrain the model and automatically generate fresh production artifacts for the backend:

```bash
cd backend
python train_model.py
```
