"""FastAPI backend connecting the frontend check-in flow to the ML model.

Production hardening applied:
- CORS origins read from CORS_ORIGINS environment variable (comma-separated).
- App lifespan used instead of deprecated @on_event("startup").
- Auth endpoints (register / login / me / logout) backed by bcrypt + JWT.
- Default care store starts empty — no hardcoded demo data.
- POST /patients endpoint so the professional portal can create patients.
- Image upload capped at MAX_UPLOAD_BYTES (10 MB).
"""

from __future__ import annotations

import json
import os
import pickle
import shutil
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

try:
    from .preprocessing import (
        build_feature_row, compute_change_and_trend, fever_alert_celsius, map_checkin_to_metrics,
    )
    from .auth import (
        AuthResponse, LoginRequest, PublicUser, RegisterRequest,
        authenticate_user, create_access_token, create_user, get_current_user,
        decode_access_token, get_user_by_id,
    )
except ImportError:
    from preprocessing import (
        build_feature_row, compute_change_and_trend, fever_alert_celsius, map_checkin_to_metrics,
    )
    from auth import (
        AuthResponse, LoginRequest, PublicUser, RegisterRequest,
        authenticate_user, create_access_token, create_user, get_current_user,
        decode_access_token, get_user_by_id,
    )

# ---------------------------------------------------------------------------
# Paths & constants
# ---------------------------------------------------------------------------

ROOT = Path(__file__).resolve().parent
ARTIFACTS_DIR = ROOT / "artifacts"
UPLOADS_DIR = ROOT / "uploads"
HISTORY_FILE = ROOT / "patient_history.json"
CARE_STORE_FILE = ROOT / "care_store.json"

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB

# ---------------------------------------------------------------------------
# CORS — read from environment; fall back to localhost dev origins
# ---------------------------------------------------------------------------

_cors_env = os.environ.get("CORS_ORIGINS", "")
ALLOWED_ORIGINS: list[str] = (
    [o.strip() for o in _cors_env.split(",") if o.strip()]
    if _cors_env
    else ["http://localhost:5173", "http://127.0.0.1:5173"]
)

# ---------------------------------------------------------------------------
# ML model globals
# ---------------------------------------------------------------------------

_model = None
_scaler = None
_label_encoder = None
_ohe = None
_feature_columns: list[str] = []


class ConnectionManager:
    """Tracks authenticated message listeners per patient conversation."""
    def __init__(self) -> None:
        self.connections: dict[str, list[WebSocket]] = {}

    async def connect(self, patient_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.connections.setdefault(patient_id, []).append(websocket)

    def disconnect(self, patient_id: str, websocket: WebSocket) -> None:
        listeners = self.connections.get(patient_id, [])
        if websocket in listeners:
            listeners.remove(websocket)
        if not listeners:
            self.connections.pop(patient_id, None)

    async def broadcast_message(self, patient_id: str, note: dict[str, Any]) -> None:
        disconnected: list[WebSocket] = []
        for websocket in self.connections.get(patient_id, []):
            try:
                await websocket.send_json({"type": "care_team_note", "patient_id": patient_id, "note": note})
            except Exception:
                disconnected.append(websocket)
        for websocket in disconnected:
            self.disconnect(patient_id, websocket)


message_connections = ConnectionManager()


def load_artifacts() -> None:
    global _model, _scaler, _label_encoder, _ohe, _feature_columns

    required = [
        "best_rf.pkl",
        "scaler.pkl",
        "label_encoder.pkl",
        "ohe.pkl",
        "feature_columns.json",
    ]
    missing = [name for name in required if not (ARTIFACTS_DIR / name).exists()]
    if missing:
        raise FileNotFoundError(
            f"Missing ML artifacts: {missing}. Run `python train_model.py` first."
        )

    with open(ARTIFACTS_DIR / "best_rf.pkl", "rb") as f:
        _model = pickle.load(f)
    with open(ARTIFACTS_DIR / "scaler.pkl", "rb") as f:
        _scaler = pickle.load(f)
    with open(ARTIFACTS_DIR / "label_encoder.pkl", "rb") as f:
        _label_encoder = pickle.load(f)
    with open(ARTIFACTS_DIR / "ohe.pkl", "rb") as f:
        _ohe = pickle.load(f)
    with open(ARTIFACTS_DIR / "feature_columns.json", encoding="utf-8") as f:
        _feature_columns = json.load(f)


# ---------------------------------------------------------------------------
# Application lifespan (replaces deprecated @app.on_event)
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):  # noqa: ARG001
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    load_artifacts()
    yield
    # Shutdown cleanup (add any teardown here)


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------

app = FastAPI(title="RecoverCare API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Care-store helpers
# ---------------------------------------------------------------------------


DEFAULT_SETTINGS: dict[str, Any] = {
    "clinic_name": "RecoverCare Surgical Recovery Center",
    "fever_threshold_c": 38.0,
    "pain_spike_threshold": 2.0,
    "mobility_drop_threshold": 15.0,
    "ml_confidence_threshold": 0.75,
    "email_notifications": True,
    "sms_alerts": False,
    "emergency_phone": "+1 (800) 555-CARE",
}


def empty_care_store() -> dict[str, Any]:
    """Production default: no hardcoded demo patients."""
    return {"doctor": None, "patients": [], "alerts": [], "settings": DEFAULT_SETTINGS}


def load_care_store() -> dict[str, Any]:
    if not CARE_STORE_FILE.exists():
        store = empty_care_store()
        save_care_store(store)
        return store
    with open(CARE_STORE_FILE, encoding="utf-8") as f:
        store = json.load(f)
    if "settings" not in store:
        store["settings"] = DEFAULT_SETTINGS
        save_care_store(store)
    return store


def save_care_store(store: dict[str, Any]) -> None:
    with open(CARE_STORE_FILE, "w", encoding="utf-8") as f:
        json.dump(store, f, indent=2)


def load_history() -> dict[str, list[dict[str, float]]]:
    if not HISTORY_FILE.exists():
        return {}
    with open(HISTORY_FILE, encoding="utf-8") as f:
        return json.load(f)


def save_history(history: dict[str, list[dict[str, float]]]) -> None:
    with open(HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(history, f, indent=2)


def find_patient(patient_id: str) -> dict[str, Any]:
    for patient in load_care_store()["patients"]:
        if patient["id"] == patient_id:
            return patient
    raise HTTPException(status_code=404, detail="Patient not found.")


# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------


class CheckInPayload(BaseModel):
    patient_id: str
    surgery_type: str = "Knee Replacement"
    recovery_day: int = 1
    feeling: float = Field(default=7, ge=0, le=10)
    pain: float = Field(default=2, ge=0, le=10)
    energy: float = Field(default=6, ge=0, le=10)
    meds_taken: str = ""
    exercises_done: str = ""
    sleep: str = ""
    specific_values: dict[str, Any] = Field(default_factory=dict)
    temperature_celsius: float | None = None
    has_symptoms: str = ""
    symptoms: list[str] = Field(default_factory=list)
    note: str = ""
    swelling_image: str | None = None
    symptom_image: str | None = None


class PredictionResponse(BaseModel):
    trajectory: str
    confidence: float
    probabilities: dict[str, float]
    fever_alert: bool
    temperature_celsius: float | None
    metrics_used: dict[str, float]
    check_in_id: str
    submitted_at: str


class CreatePatientRequest(BaseModel):
    """Payload sent by the professional CreatePlan wizard."""
    name: str = Field(..., min_length=1)
    age: int = Field(..., ge=0, le=130)
    recovery_type: str
    duration: int = Field(..., ge=1)
    doctor_id: str = ""
    email: str = ""
    address: str = ""
    phone: str = ""
    blood_group: str = ""
    allergies: str = ""
    medications: list[dict[str, Any]] = Field(default_factory=list)
    exercises: list[dict[str, Any]] = Field(default_factory=list)
    next_appointment: dict[str, Any] = Field(default_factory=dict)


class SettingsPayload(BaseModel):
    clinic_name: str = "RecoverCare Surgical Recovery Center"
    fever_threshold_c: float = Field(default=38.0, ge=35.0, le=43.0)
    pain_spike_threshold: float = Field(default=2.0, ge=0.5, le=10.0)
    mobility_drop_threshold: float = Field(default=15.0, ge=5.0, le=50.0)
    ml_confidence_threshold: float = Field(default=0.75, ge=0.5, le=0.99)
    email_notifications: bool = True
    sms_alerts: bool = False
    emergency_phone: str = "+1 (800) 555-CARE"


class AppointmentPayload(BaseModel):
    patient_id: str
    date: str
    time: str
    purpose: str
    professional: str = ""


class CareTeamNotePayload(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class MedicationListPayload(BaseModel):
    medications: list[dict[str, Any]] = Field(default_factory=list)


class CreateDoctorRequest(BaseModel):
    name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=8)
    specialty: str = Field(..., min_length=2)
    surgery_type: str = Field(..., min_length=2)
    license_number: str = Field(..., min_length=3)
    phone: str = Field(..., min_length=5)
    address: str = Field(..., min_length=5)


# ---------------------------------------------------------------------------
# Auth endpoints
# ---------------------------------------------------------------------------


@app.post("/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest) -> AuthResponse:
    """Register a new user account."""
    try:
        user = create_user(
            role=req.role,
            name=req.name,
            email=req.email,
            password=req.password,
            title=req.title,
            surgery_type=req.surgery_type,
            is_admin=req.is_admin,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    token = create_access_token(user)
    return AuthResponse(access_token=token, user=user)


@app.post("/auth/login", response_model=AuthResponse)
def login(req: LoginRequest) -> AuthResponse:
    """Authenticate and receive a JWT."""
    try:
        user = authenticate_user(email=req.email, password=req.password, role=req.role)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    token = create_access_token(user)
    return AuthResponse(access_token=token, user=user)


@app.get("/auth/me", response_model=PublicUser)
def me(current_user: PublicUser = Depends(get_current_user)) -> PublicUser:
    """Return the currently authenticated user."""
    return current_user


@app.post("/auth/logout")
def logout() -> dict[str, str]:
    """
    Stateless JWT logout — client must discard the token.
    For server-side revocation, add a token blocklist here.
    """
    return {"detail": "Logged out. Discard your token on the client."}


# ---------------------------------------------------------------------------
# Core API endpoints
# ---------------------------------------------------------------------------


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/care")
def get_care_data(
    surgery_type: str | None = None,
    doctor_id: str | None = None,
) -> dict[str, Any]:
    """Persisted care data consumed by both professional and patient views.
    Optional surgery_type and doctor_id filters allow field-scoped views."""
    store = load_care_store()
    patients = store.get("patients", [])
    alerts = store.get("alerts", [])

    if surgery_type and surgery_type.lower() != "all":
        patients = [p for p in patients if p.get("recoveryType", "").lower() == surgery_type.lower()]
        alerts = [a for a in alerts if a.get("recoveryType", "").lower() == surgery_type.lower()]
    elif doctor_id:
        patients = [p for p in patients if p.get("doctor_id") == doctor_id]
        pat_ids = {p["id"] for p in patients}
        alerts = [a for a in alerts if a.get("patient_id") in pat_ids]

    return {
        **store,
        "patients": patients,
        "alerts": alerts,
        "all_patients": store.get("patients", []),
        "all_alerts": store.get("alerts", []),
    }


@app.get("/patients/{patient_id}")
def get_patient(patient_id: str) -> dict[str, Any]:
    return find_patient(patient_id)


@app.post("/patients", status_code=status.HTTP_201_CREATED)
def create_patient(req: CreatePatientRequest) -> dict[str, Any]:
    """Create a new patient record from the professional CreatePlan wizard."""
    store = load_care_store()
    patient_id = f"patient_{uuid.uuid4().hex[:12]}"
    new_patient: dict[str, Any] = {
        "id": patient_id,
        "doctor_id": req.doctor_id,
        "name": req.name,
        "age": req.age,
        "email": req.email,
        "address": req.address,
        "phone": req.phone,
        "blood_group": req.blood_group,
        "allergies": req.allergies,
        "recoveryType": req.recovery_type,
        "day": 0,
        "duration": req.duration,
        "status": "on-track",
        "score": 0,
        "lastCheckIn": "Never",
        "mlInsight": "Awaiting first check-in",
        "action": "View",
        "medications": req.medications,
        "exercises": req.exercises,
        "nextAppointment": req.next_appointment,
        "history": [],
        "latest_prediction": None,
        "care_team_notes": [],
    }
    store["patients"].append(new_patient)
    save_care_store(store)
    return new_patient


@app.post("/doctors", status_code=status.HTTP_201_CREATED)
def create_doctor(
    req: CreateDoctorRequest,
    current_user: PublicUser = Depends(get_current_user),
) -> dict[str, Any]:
    """Create a clinician account and add it to the administrator-managed directory."""
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access is required.")
    try:
        user = create_user(
            role="professional",
            name=req.name,
            email=req.email,
            password=req.password,
            title=req.specialty,
            surgery_type=req.surgery_type,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc
    doctor = {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "specialty": req.specialty,
        "surgery_type": req.surgery_type,
        "license_number": req.license_number,
        "phone": req.phone,
        "address": req.address,
        "is_admin": False,
    }
    store = load_care_store()
    store.setdefault("doctors", []).append(doctor)
    save_care_store(store)
    return doctor


@app.post("/patients/{patient_id}/notes", status_code=status.HTTP_201_CREATED)
async def add_care_team_note(
    patient_id: str,
    payload: CareTeamNotePayload,
    current_user: PublicUser = Depends(get_current_user),
) -> dict[str, Any]:
    """Persist a non-urgent message between a patient and their care team."""
    store = load_care_store()
    for patient in store.get("patients", []):
        if patient["id"] == patient_id:
            note = {
                "id": f"note_{uuid.uuid4().hex[:12]}",
                "message": payload.message.strip(),
                "sender": "Care team" if current_user.role == "professional" else "Patient",
                "sender_name": current_user.name,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
            patient.setdefault("care_team_notes", []).append(note)
            save_care_store(store)
            await message_connections.broadcast_message(patient_id, note)
            return note
    raise HTTPException(status_code=404, detail="Patient not found.")


@app.put("/patients/{patient_id}/medications")
def update_patient_medications(patient_id: str, payload: MedicationListPayload) -> dict[str, Any]:
    """Replace a patient's medication schedule from the clinician profile."""
    cleaned = []
    for medication in payload.medications:
        name = str(medication.get("name", "")).strip()
        if name:
            cleaned.append({
                "name": name,
                "time": str(medication.get("time", "")).strip(),
                "status": str(medication.get("status", "Pending")).strip() or "Pending",
            })
    store = load_care_store()
    for patient in store.get("patients", []):
        if patient["id"] == patient_id:
            patient["medications"] = cleaned
            save_care_store(store)
            return {"medications": cleaned}
    raise HTTPException(status_code=404, detail="Patient not found.")


@app.websocket("/ws/patients/{patient_id}")
async def patient_message_socket(websocket: WebSocket, patient_id: str) -> None:
    """Authenticated live updates for one patient-care-team conversation."""
    token = websocket.query_params.get("token", "")
    try:
        user_id = str(decode_access_token(token)["sub"])
        user = get_user_by_id(user_id)
    except Exception:
        await websocket.close(code=1008)
        return

    patient = next((item for item in load_care_store().get("patients", []) if item["id"] == patient_id), None)
    is_assigned_clinician = user and user.role == "professional" and (
        user.is_admin or (patient and (patient.get("doctor_id") == user.id or patient.get("recoveryType") == user.surgery_type))
    )
    if not user or not patient or (user.role == "patient" and user.id != patient_id) or (user.role != "patient" and not is_assigned_clinician):
        await websocket.close(code=1008)
        return

    await message_connections.connect(patient_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        message_connections.disconnect(patient_id, websocket)


@app.get("/settings")
def get_settings() -> dict[str, Any]:
    """Retrieve practice settings and clinical alert thresholds."""
    return load_care_store().get("settings", DEFAULT_SETTINGS)


@app.put("/settings")
def update_settings(payload: SettingsPayload) -> dict[str, Any]:
    """Update practice settings and clinical alert thresholds."""
    store = load_care_store()
    store["settings"] = payload.model_dump()
    save_care_store(store)
    return store["settings"]


@app.post("/appointments")
def schedule_appointment(payload: AppointmentPayload) -> dict[str, Any]:
    """Schedule or update an upcoming patient appointment."""
    store = load_care_store()
    patient_found = False
    appointment_data = {
        "date": payload.date,
        "time": payload.time,
        "purpose": payload.purpose,
        "professional": payload.professional,
    }
    for p in store.get("patients", []):
        if p["id"] == payload.patient_id:
            p["nextAppointment"] = appointment_data
            p.setdefault("appointments", []).append(appointment_data)
            patient_found = True
            break
    if not patient_found:
        raise HTTPException(status_code=404, detail="Patient not found.")
    save_care_store(store)
    return {"status": "ok", "appointment": appointment_data}


@app.post("/alerts/{alert_id}/dismiss")
def dismiss_alert(alert_id: str) -> dict[str, Any]:
    """Dismiss a clinical alert and persist state."""
    store = load_care_store()
    store["alerts"] = [a for a in store.get("alerts", []) if a.get("id") != alert_id]
    save_care_store(store)
    return {"status": "ok", "dismissed_id": alert_id}


@app.get("/model/features")
def model_features() -> dict[str, Any]:
    return {
        "features": _feature_columns,
        "surgery_types": ["Appendectomy", "C-Section", "CABG", "Knee Replacement"],
        "outputs": list(_label_encoder.classes_),
    }


@app.post("/check-in", response_model=PredictionResponse)
def submit_check_in(payload: CheckInPayload) -> PredictionResponse:
    patient = find_patient(payload.patient_id)
    history_store = load_history()
    patient_history = history_store.get(payload.patient_id, [])

    current_metrics = map_checkin_to_metrics(payload.model_dump())
    full_metrics = compute_change_and_trend(current_metrics, patient_history)

    feature_row = build_feature_row(
        full_metrics,
        payload.surgery_type,
        _ohe,
        _feature_columns,
    )
    scaled = _scaler.transform(feature_row)

    prediction_idx = int(_model.predict(scaled)[0])
    probabilities = _model.predict_proba(scaled)[0]
    trajectory = _label_encoder.inverse_transform([prediction_idx])[0]

    prob_map = {
        str(cls): float(prob)
        for cls, prob in zip(_label_encoder.classes_, probabilities)
    }
    confidence = float(max(probabilities))

    patient_history.append(current_metrics)
    history_store[payload.patient_id] = patient_history[-30:]
    save_history(history_store)

    check_in_id = str(uuid.uuid4())
    fever = fever_alert_celsius(payload.temperature_celsius)

    # Determine the previous metrics for anomaly delta computation
    previous_metrics = patient_history[-2] if len(patient_history) >= 2 else {}

    status_map = {
        "Normal": "on-track", "On Track": "on-track",
        "Delayed": "delayed", "Concerning": "concerning",
    }
    patient["status"] = status_map.get(str(trajectory), "on-track")
    patient["score"] = round(confidence * 100)
    patient["lastCheckIn"] = "Today"
    patient["mlInsight"] = str(trajectory)
    patient["day"] = max(int(patient.get("day", 0)), int(payload.recovery_day))
    patient.setdefault("history", []).append({
        "day": f"Day {patient['day']}",
        "score": patient["score"],
        "pain": round(current_metrics["pain"]),
        "mobility": round(current_metrics["mobility"]),
    })
    patient["history"] = patient["history"][-14:]

    # Store full prediction metadata (including metric deltas) for the UI
    patient["latest_prediction"] = {
        "trajectory": str(trajectory),
        "confidence": round(confidence, 4),
        "probabilities": prob_map,
        "submitted_at": datetime.now(timezone.utc).isoformat(),
        "fever_alert": fever,
        # Metric deltas let the frontend build real anomaly signals
        "metric_deltas": {
            metric: round(current_metrics.get(metric, 0) - previous_metrics.get(metric, current_metrics.get(metric, 0)), 2)
            for metric in ["pain", "mobility", "exercise_adherence", "fatigue", "medication_adherence"]
        },
        "current_metrics": {k: round(v, 2) for k, v in current_metrics.items()},
    }

    store = load_care_store()
    for index, stored_patient in enumerate(store["patients"]):
        if stored_patient["id"] == payload.patient_id:
            store["patients"][index] = patient
            break
    save_care_store(store)

    return PredictionResponse(
        trajectory=trajectory,
        confidence=round(confidence, 4),
        probabilities=prob_map,
        fever_alert=fever,
        temperature_celsius=payload.temperature_celsius,
        metrics_used=full_metrics,
        check_in_id=check_in_id,
        submitted_at=datetime.now(timezone.utc).isoformat(),
    )


@app.post("/check-in/upload")
async def upload_check_in_image(
    file: UploadFile = File(...),
    image_type: str = Form("symptom"),
) -> dict[str, str]:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are supported.")

    # Read and enforce file size limit
    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds the {MAX_UPLOAD_BYTES // (1024 * 1024)} MB size limit.",
        )

    suffix = Path(file.filename or "upload.jpg").suffix or ".jpg"
    filename = f"{image_type}_{uuid.uuid4().hex}{suffix}"
    destination = UPLOADS_DIR / filename
    destination.write_bytes(content)

    return {
        "filename": filename,
        "url": f"/api/uploads/{filename}",
        "image_type": image_type,
    }


@app.get("/uploads/{filename}")
def get_upload(filename: str) -> FileResponse:
    path = (UPLOADS_DIR / filename).resolve()
    if UPLOADS_DIR.resolve() not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(path)
