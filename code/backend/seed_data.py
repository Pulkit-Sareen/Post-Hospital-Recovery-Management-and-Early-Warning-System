"""
Seed temporary doctors and patients into RecoverCare.

Structure:
- 4 Surgery Types: Appendectomy, C-Section, CABG, Knee Replacement
- 1 Doctor per surgery type (4 doctors total)
- 3 Patients per doctor (12 patients total)
- Real hashed passwords and JWT-ready accounts in users.json
- Complete clinical recovery metrics, history, appointments, and predictions in care_store.json
- Rolling daily metrics in patient_history.json for real trend calculation
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

try:
    from .auth import hash_password
except ImportError:
    from auth import hash_password

ROOT = Path(__file__).resolve().parent
USERS_FILE = ROOT / "users.json"
CARE_STORE_FILE = ROOT / "care_store.json"
PATIENT_HISTORY_FILE = ROOT / "patient_history.json"

DEFAULT_PASSWORD = "Password123!"

ADMIN_DOCTOR = {
    "id": "admin_director",
    "name": "Dr. Arthur Pendelton",
    "email": "admin@recovercare.local",
    "specialty": "Chief Medical Officer (CMO)",
    "surgery_type": "All",
    "is_admin": True,
}

SEED_DOCTORS = [
    {
        "id": "doc_appendectomy",
        "name": "Dr. Sarah Jenkins",
        "email": "dr.jenkins@recovercare.local",
        "specialty": "General Surgery",
        "surgery_type": "Appendectomy",
        "is_admin": False,
    },
    {
        "id": "doc_csection",
        "name": "Dr. Elena Rostova",
        "email": "dr.rostova@recovercare.local",
        "specialty": "Obstetrics & Gynecology",
        "surgery_type": "C-Section",
        "is_admin": False,
    },
    {
        "id": "doc_cabg",
        "name": "Dr. Marcus Vance",
        "email": "dr.vance@recovercare.local",
        "specialty": "Cardiothoracic Surgery",
        "surgery_type": "CABG",
        "is_admin": False,
    },
    {
        "id": "doc_kneereplacement",
        "name": "Dr. Daksh Patel",
        "email": "dr.patel@recovercare.local",
        "specialty": "Orthopedic Surgery",
        "surgery_type": "Knee Replacement",
        "is_admin": False,
    },
]

PATIENTS_CONFIG = {
    "Appendectomy": [
        {
            "id": "pat_liam",
            "name": "Liam Miller",
            "age": 24,
            "email": "liam.miller@patient.local",
            "day": 5,
            "duration": 21,
            "status": "on-track",
            "score": 88,
            "trajectory": "Normal",
            "confidence": 0.88,
            "pain": 2,
            "mobility": 75,
            "adherence": 100,
            "medications": [
                {"name": "Ibuprofen 400mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Acetaminophen 500mg", "time": "12:00 PM", "status": "Taken"},
            ],
            "exercises": [
                {"name": "Light hallway walking", "detail": "10 minutes", "status": "Completed"},
                {"name": "Deep breathing", "detail": "3 x 5 reps", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 20, 2026",
                "time": "10:00 AM",
                "purpose": "Post-op abdominal incision follow-up",
            },
        },
        {
            "id": "pat_olivia",
            "name": "Olivia Davis",
            "age": 31,
            "email": "olivia.davis@patient.local",
            "day": 8,
            "duration": 21,
            "status": "delayed",
            "score": 62,
            "trajectory": "Delayed",
            "confidence": 0.62,
            "pain": 5,
            "mobility": 50,
            "adherence": 75,
            "medications": [
                {"name": "Ibuprofen 600mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Ondansetron 4mg", "time": "2:00 PM", "status": "Pending"},
            ],
            "exercises": [
                {"name": "Gentle core pacing", "detail": "5 minutes", "status": "Completed"},
                {"name": "Short walks", "detail": "10 minutes", "status": "Pending"},
            ],
            "appointment": {
                "date": "October 16, 2026",
                "time": "2:30 PM",
                "purpose": "Wound check & pain medication adjustment",
            },
        },
        {
            "id": "pat_ethan",
            "name": "Ethan Wilson",
            "age": 45,
            "email": "ethan.wilson@patient.local",
            "day": 3,
            "duration": 21,
            "status": "concerning",
            "score": 41,
            "trajectory": "Concerning",
            "confidence": 0.81,
            "pain": 7,
            "mobility": 35,
            "adherence": 50,
            "medications": [
                {"name": "Acetaminophen 1000mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Cephalexin 500mg", "time": "12:00 PM", "status": "Taken"},
            ],
            "exercises": [
                {"name": "Breathing spirometer", "detail": "10 breaths/hr", "status": "Pending"},
                {"name": "Bed mobility", "detail": "As tolerated", "status": "Pending"},
            ],
            "appointment": {
                "date": "October 14, 2026",
                "time": "9:00 AM",
                "purpose": "Urgent wound evaluation — elevated temperature",
            },
        },
    ],
    "C-Section": [
        {
            "id": "pat_sophia",
            "name": "Sophia Martinez",
            "age": 28,
            "email": "sophia.martinez@patient.local",
            "day": 12,
            "duration": 42,
            "status": "on-track",
            "score": 91,
            "trajectory": "On Track",
            "confidence": 0.91,
            "pain": 2,
            "mobility": 80,
            "adherence": 100,
            "medications": [
                {"name": "Prenatal Multivitamin", "time": "9:00 AM", "status": "Taken"},
                {"name": "Ibuprofen 400mg", "time": "1:00 PM", "status": "Taken"},
            ],
            "exercises": [
                {"name": "Pelvic floor gentle activation", "detail": "2 x 10 reps", "status": "Completed"},
                {"name": "Stroller walk", "detail": "15 minutes", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 24, 2026",
                "time": "11:15 AM",
                "purpose": "2-week postpartum surgical incision check",
            },
        },
        {
            "id": "pat_emily",
            "name": "Emily Taylor",
            "age": 34,
            "email": "emily.taylor@patient.local",
            "day": 6,
            "duration": 42,
            "status": "on-track",
            "score": 84,
            "trajectory": "Normal",
            "confidence": 0.84,
            "pain": 3,
            "mobility": 70,
            "adherence": 100,
            "medications": [
                {"name": "Acetaminophen 650mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Docusate sodium 100mg", "time": "8:00 PM", "status": "Pending"},
            ],
            "exercises": [
                {"name": "Gentle postural stretching", "detail": "5 minutes", "status": "Completed"},
                {"name": "Hallway walk", "detail": "10 minutes", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 21, 2026",
                "time": "1:30 PM",
                "purpose": "Routine post-cesarean progress check",
            },
        },
        {
            "id": "pat_maya",
            "name": "Maya Anderson",
            "age": 32,
            "email": "maya.anderson@patient.local",
            "day": 14,
            "duration": 42,
            "status": "delayed",
            "score": 58,
            "trajectory": "Delayed",
            "confidence": 0.72,
            "pain": 5,
            "mobility": 55,
            "adherence": 60,
            "medications": [
                {"name": "Ibuprofen 600mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Iron Supplement 65mg", "time": "12:00 PM", "status": "Pending"},
            ],
            "exercises": [
                {"name": "Diaphragmatic breathing", "detail": "3 x 5 reps", "status": "Completed"},
                {"name": "Walking", "detail": "10 minutes", "status": "Pending"},
            ],
            "appointment": {
                "date": "October 18, 2026",
                "time": "3:00 PM",
                "purpose": "Fatigue and incision tenderness review",
            },
        },
    ],
    "CABG": [
        {
            "id": "pat_robert",
            "name": "Robert Chen",
            "age": 62,
            "email": "robert.chen@patient.local",
            "day": 21,
            "duration": 56,
            "status": "on-track",
            "score": 79,
            "trajectory": "On Track",
            "confidence": 0.79,
            "pain": 2,
            "mobility": 68,
            "adherence": 95,
            "medications": [
                {"name": "Metoprolol 25mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Aspirin 81mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Atorvastatin 40mg", "time": "8:00 PM", "status": "Pending"},
            ],
            "exercises": [
                {"name": "Cardiac rehab walking", "detail": "20 minutes", "status": "Completed"},
                {"name": "Incentive spirometry", "detail": "10 breaths", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 28, 2026",
                "time": "10:30 AM",
                "purpose": "Cardiac rehabilitation & sternal check",
            },
        },
        {
            "id": "pat_james",
            "name": "James Walker",
            "age": 58,
            "email": "james.walker@patient.local",
            "day": 12,
            "duration": 56,
            "status": "concerning",
            "score": 46,
            "trajectory": "Concerning",
            "confidence": 0.83,
            "pain": 6,
            "mobility": 42,
            "adherence": 60,
            "medications": [
                {"name": "Metoprolol 50mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Furosemide 20mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Aspirin 81mg", "time": "12:00 PM", "status": "Pending"},
            ],
            "exercises": [
                {"name": "Assisted hallway walking", "detail": "10 minutes", "status": "Pending"},
                {"name": "Leg elevation", "detail": "3 x 20 minutes", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 15, 2026",
                "time": "9:30 AM",
                "purpose": "Review shortness of breath & bilateral leg edema",
            },
        },
        {
            "id": "pat_david",
            "name": "David Brown",
            "age": 67,
            "email": "david.brown@patient.local",
            "day": 35,
            "duration": 56,
            "status": "on-track",
            "score": 86,
            "trajectory": "Normal",
            "confidence": 0.86,
            "pain": 1,
            "mobility": 78,
            "adherence": 100,
            "medications": [
                {"name": "Metoprolol 25mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Clopidogrel 75mg", "time": "8:00 AM", "status": "Taken"},
            ],
            "exercises": [
                {"name": "Treadmill walking", "detail": "25 minutes", "status": "Completed"},
                {"name": "Light resistance band", "detail": "2 x 10 reps", "status": "Completed"},
            ],
            "appointment": {
                "date": "November 04, 2026",
                "time": "11:00 AM",
                "purpose": "6-week cardiac milestone & stress echo",
            },
        },
    ],
    "Knee Replacement": [
        {
            "id": "pat_shivam",
            "name": "Shivam Sharma",
            "age": 36,
            "email": "shivam.sharma@patient.local",
            "day": 14,
            "duration": 42,
            "status": "on-track",
            "score": 85,
            "trajectory": "On Track",
            "confidence": 0.85,
            "pain": 2,
            "mobility": 75,
            "adherence": 100,
            "medications": [
                {"name": "Acetaminophen 500mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Meloxicam 15mg", "time": "8:00 AM", "status": "Taken"},
            ],
            "exercises": [
                {"name": "Knee flexion extension ROM", "detail": "3 x 12 reps", "status": "Completed"},
                {"name": "Stationary cycling", "detail": "15 minutes", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 22, 2026",
                "time": "10:30 AM",
                "purpose": "Orthopedic range-of-motion review",
            },
        },
        {
            "id": "pat_emma",
            "name": "Emma White",
            "age": 52,
            "email": "emma.white@patient.local",
            "day": 18,
            "duration": 42,
            "status": "delayed",
            "score": 64,
            "trajectory": "Delayed",
            "confidence": 0.69,
            "pain": 5,
            "mobility": 52,
            "adherence": 70,
            "medications": [
                {"name": "Celecoxib 200mg", "time": "8:00 AM", "status": "Taken"},
                {"name": "Acetaminophen 500mg", "time": "1:00 PM", "status": "Pending"},
            ],
            "exercises": [
                {"name": "Quadriceps sets", "detail": "3 x 10 reps", "status": "Completed"},
                {"name": "Heel slides", "detail": "3 x 10 reps", "status": "Pending"},
            ],
            "appointment": {
                "date": "October 19, 2026",
                "time": "2:00 PM",
                "purpose": "Physical therapy review for persistent knee stiffness",
            },
        },
        {
            "id": "pat_lucas",
            "name": "Lucas Harris",
            "age": 48,
            "email": "lucas.harris@patient.local",
            "day": 7,
            "duration": 42,
            "status": "on-track",
            "score": 89,
            "trajectory": "Normal",
            "confidence": 0.89,
            "pain": 3,
            "mobility": 65,
            "adherence": 100,
            "medications": [
                {"name": "Aspirin 81mg (DVT prophylaxis)", "time": "8:00 AM", "status": "Taken"},
                {"name": "Acetaminophen 500mg", "time": "12:00 PM", "status": "Taken"},
            ],
            "exercises": [
                {"name": "Ankle pumps", "detail": "20 reps every hour", "status": "Completed"},
                {"name": "Straight leg raises", "detail": "3 x 10 reps", "status": "Completed"},
            ],
            "appointment": {
                "date": "October 25, 2026",
                "time": "11:30 AM",
                "purpose": "1-week surgical staple check & PT progress",
            },
        },
    ],
}


def build_patient_history(day: int, base_score: int, base_pain: int, base_mobility: int) -> list[dict]:
    history = []
    for d in range(max(1, day - 13), day + 1):
        progress_ratio = d / max(day, 1)
        history.append({
            "day": f"Day {d}",
            "score": min(100, max(20, round(base_score - (1 - progress_ratio) * 15))),
            "pain": max(1, min(10, round(base_pain + (1 - progress_ratio) * 2.5))),
            "mobility": min(100, max(20, round(base_mobility - (1 - progress_ratio) * 12))),
        })
    return history


def build_synthetic_profile(patient_id: str) -> dict:
    """Create deterministic fictional demographic/clinical details for every demo patient."""
    number = sum(ord(char) for char in patient_id)
    streets = ["Maple Avenue", "Cedar Lane", "Lakeview Road", "Willow Street", "Parkside Drive", "Meadow Court"]
    blood_groups = ["O+", "A+", "B+", "AB+", "O-", "A-"]
    allergies = ["No known allergies", "Penicillin", "Latex", "Sulfonamide antibiotics", "Shellfish", "No known allergies"]
    return {
        "address": f"{100 + number % 800} {streets[number % len(streets)]}, Springfield",
        "phone": f"+1 (555) {100 + number % 800:03d}-{1000 + number % 9000:04d}",
        "blood_group": blood_groups[number % len(blood_groups)],
        "allergies": allergies[number % len(allergies)],
    }


def build_additional_patients(surgery_type: str) -> list[dict]:
    """Two complete fictional records per specialty so each clinician has five patients."""
    templates = {
        "Appendectomy": {
            "people": [("Nora Brooks", 38), ("Daniel Kim", 29)],
            "duration": 21,
            "medications": [("Acetaminophen 500mg", "8:00 AM"), ("Ibuprofen 400mg", "2:00 PM")],
            "exercises": [("Short outdoor walk", "15 minutes"), ("Deep breathing", "3 x 10 breaths")],
            "purpose": "Post-operative abdominal recovery review",
        },
        "C-Section": {
            "people": [("Aisha Khan", 30), ("Grace Turner", 35)],
            "duration": 42,
            "medications": [("Ibuprofen 400mg", "8:00 AM"), ("Prenatal Multivitamin", "12:00 PM")],
            "exercises": [("Gentle walking", "15 minutes"), ("Pelvic floor exercise", "2 x 10 reps")],
            "purpose": "Postpartum incision and recovery review",
        },
        "CABG": {
            "people": [("Michael Reed", 64), ("Patricia Moore", 60)],
            "duration": 56,
            "medications": [("Aspirin 81mg", "8:00 AM"), ("Metoprolol 25mg", "8:00 PM")],
            "exercises": [("Cardiac rehabilitation walk", "20 minutes"), ("Incentive spirometry", "10 breaths")],
            "purpose": "Cardiac rehabilitation and sternal recovery review",
        },
        "Knee Replacement": {
            "people": [("Priya Nair", 57), ("George Allen", 69)],
            "duration": 42,
            "medications": [("Acetaminophen 500mg", "8:00 AM"), ("Aspirin 81mg", "8:00 PM")],
            "exercises": [("Heel slides", "3 x 10 reps"), ("Supported walking", "15 minutes")],
            "purpose": "Orthopedic range-of-motion and incision review",
        },
    }
    config = templates[surgery_type]
    slug = surgery_type.lower().replace("-", "").replace(" ", "")
    records = []
    for index, (name, age) in enumerate(config["people"], start=4):
        delayed = index == 5
        status = "delayed" if delayed else "on-track"
        records.append({
            "id": f"pat_{slug}_{index}",
            "name": name,
            "age": age,
            "email": f"{name.lower().replace(' ', '.')}@patient.local",
            "day": 10 + index,
            "duration": config["duration"],
            "status": status,
            "score": 66 if delayed else 86,
            "trajectory": "Delayed" if delayed else "On Track",
            "confidence": 0.71 if delayed else 0.86,
            "pain": 5 if delayed else 2,
            "mobility": 55 if delayed else 76,
            "adherence": 70 if delayed else 95,
            "medications": [{"name": name, "time": time, "status": "Pending" if pos else "Taken"} for pos, (name, time) in enumerate(config["medications"])],
            "exercises": [{"name": name, "detail": detail, "status": "Pending" if delayed and pos else "Completed"} for pos, (name, detail) in enumerate(config["exercises"])],
            "appointment": {"date": "November 12, 2026" if delayed else "November 18, 2026", "time": "10:15 AM" if delayed else "2:00 PM", "purpose": config["purpose"]},
        })
    return records


def seed_database():
    now_iso = datetime.now(timezone.utc).isoformat()
    hashed_pwd = hash_password(DEFAULT_PASSWORD)

    users = []
    care_patients = []
    care_alerts = []
    patient_history_map = {}

    # 0. Add Admin user account
    users.append({
        "id": ADMIN_DOCTOR["id"],
        "role": "professional",
        "name": ADMIN_DOCTOR["name"],
        "email": ADMIN_DOCTOR["email"],
        "title": "Chief Medical Officer (Admin)",
        "surgery_type": "All",
        "is_admin": True,
        "password_hash": hashed_pwd,
        "created_at": now_iso,
    })

    for doc in SEED_DOCTORS:
        # 1. Add doctor user account
        users.append({
            "id": doc["id"],
            "role": "professional",
            "name": doc["name"],
            "email": doc["email"],
            "title": doc["specialty"],
            "surgery_type": doc["surgery_type"],
            "is_admin": False,
            "password_hash": hashed_pwd,
            "created_at": now_iso,
        })

        surgery_type = doc["surgery_type"]
        patients_for_surgery = PATIENTS_CONFIG[surgery_type] + build_additional_patients(surgery_type)

        for p_data in patients_for_surgery:
            profile = build_synthetic_profile(p_data["id"])
            # 2. Add patient user account
            users.append({
                "id": p_data["id"],
                "role": "patient",
                "name": p_data["name"],
                "email": p_data["email"],
                **profile,
                "title": f"{surgery_type} Patient",
                "surgery_type": surgery_type,
                "is_admin": False,
                "password_hash": hashed_pwd,
                "created_at": now_iso,
            })

            # 3. Build history curves
            history_curve = build_patient_history(
                p_data["day"], p_data["score"], p_data["pain"], p_data["mobility"]
            )

            # 4. Care store patient record
            care_patients.append({
                "id": p_data["id"],
                "doctor_id": doc["id"],
                "name": p_data["name"],
                "age": p_data["age"],
                "email": p_data["email"],
                **profile,
                "recoveryType": surgery_type,
                "day": p_data["day"],
                "duration": p_data["duration"],
                "status": p_data["status"],
                "score": p_data["score"],
                "lastCheckIn": "Today",
                "mlInsight": f"{p_data['trajectory']} trajectory",
                "action": "View",
                "medications": p_data["medications"],
                "exercises": p_data["exercises"],
                "nextAppointment": {
                    "date": p_data["appointment"]["date"],
                    "time": p_data["appointment"]["time"],
                    "professional": doc["name"],
                    "purpose": p_data["appointment"]["purpose"],
                },
                "history": history_curve,
                "latest_prediction": {
                    "trajectory": p_data["trajectory"],
                    "confidence": p_data["confidence"],
                    "probabilities": {
                        "Normal": 0.85 if p_data["trajectory"] == "Normal" else 0.10,
                        "On Track": 0.85 if p_data["trajectory"] == "On Track" else 0.12,
                        "Delayed": 0.70 if p_data["trajectory"] == "Delayed" else 0.08,
                        "Concerning": 0.81 if p_data["trajectory"] == "Concerning" else 0.05,
                    },
                    "submitted_at": now_iso,
                    "fever_alert": p_data["status"] == "concerning",
                    "metric_deltas": {
                        "pain": 2.0 if p_data["status"] == "concerning" else (1.0 if p_data["status"] == "delayed" else -0.5),
                        "mobility": -15.0 if p_data["status"] == "concerning" else (-8.0 if p_data["status"] == "delayed" else 4.0),
                        "exercise_adherence": -30.0 if p_data["status"] == "concerning" else (-15.0 if p_data["status"] == "delayed" else 5.0),
                        "fatigue": 2.5 if p_data["status"] == "concerning" else 0.0,
                        "medication_adherence": -25.0 if p_data["status"] == "concerning" else 0.0,
                    },
                    "current_metrics": {
                        "pain": float(p_data["pain"]),
                        "mobility": float(p_data["mobility"]),
                        "exercise_adherence": float(p_data["adherence"]),
                        "sleep_hours": 7.0,
                        "fatigue": 4.0 if p_data["status"] != "concerning" else 7.5,
                        "medication_adherence": 100.0 if p_data["status"] != "concerning" else 60.0,
                    },
                },
                "care_team_notes": [],
            })

            # 5. Patient history for rolling ML metrics
            patient_history_map[p_data["id"]] = [
                {
                    "recovery_day": float(max(1, p_data["day"] - 2)),
                    "pain": float(p_data["pain"] + (1 if p_data["status"] == "concerning" else 0)),
                    "mobility": float(p_data["mobility"] - (5 if p_data["status"] != "concerning" else 0)),
                    "exercise_adherence": float(p_data["adherence"]),
                    "sleep_hours": 7.0,
                    "fatigue": 4.0,
                    "medication_adherence": 100.0,
                },
                {
                    "recovery_day": float(max(1, p_data["day"] - 1)),
                    "pain": float(p_data["pain"]),
                    "mobility": float(p_data["mobility"]),
                    "exercise_adherence": float(p_data["adherence"]),
                    "sleep_hours": 7.0,
                    "fatigue": 4.0,
                    "medication_adherence": 100.0,
                },
            ]

            # 6. Add clinical alerts for delayed or concerning patients
            if p_data["status"] == "concerning":
                care_alerts.append({
                    "id": f"alt_{p_data['id']}",
                    "patient": p_data["name"],
                    "patient_id": p_data["id"],
                    "type": "Anomaly",
                    "severity": "High",
                    "recoveryType": surgery_type,
                    "date": "Today",
                    "title": f"Unusual recovery trajectory detected — {p_data['name']}",
                    "description": f"Significant pain spike and mobility decrease on post-op day {p_data['day']}. Clinical follow-up recommended.",
                })
            elif p_data["status"] == "delayed":
                care_alerts.append({
                    "id": f"alt_{p_data['id']}",
                    "patient": p_data["name"],
                    "patient_id": p_data["id"],
                    "type": "Delayed",
                    "severity": "Medium",
                    "recoveryType": surgery_type,
                    "date": "Today",
                    "title": f"Delayed recovery progression — {p_data['name']}",
                    "description": f"Progress markers below expected benchmark on post-op day {p_data['day']}. Consider therapy adjustment.",
                })

    # Write users.json
    with open(USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, indent=2)

    # Read existing settings if available
    existing_settings = None
    if CARE_STORE_FILE.exists():
        try:
            with open(CARE_STORE_FILE, encoding="utf-8") as f:
                existing_settings = json.load(f).get("settings")
        except Exception:
            pass

    # Write care_store.json
    care_store = {
        "doctor": ADMIN_DOCTOR,  # Default doctor/admin reference
        "doctors": [ADMIN_DOCTOR] + SEED_DOCTORS,
        "patients": care_patients,
        "alerts": care_alerts,
    }
    if existing_settings:
        care_store["settings"] = existing_settings

    with open(CARE_STORE_FILE, "w", encoding="utf-8") as f:
        json.dump(care_store, f, indent=2)

    # Write patient_history.json
    with open(PATIENT_HISTORY_FILE, "w", encoding="utf-8") as f:
        json.dump(patient_history_map, f, indent=2)

    print(f"Successfully seeded:")
    print(f"- 1 Admin / Chief Medical Officer ({ADMIN_DOCTOR['email']})")
    print(f"- {len(SEED_DOCTORS)} Specialized Field Doctors")
    print(f"- {len(care_patients)} Patients (5 per surgery type)")
    print(f"- {len(users)} Total user accounts with password: '{DEFAULT_PASSWORD}'")
    print(f"- {len(care_alerts)} Clinical alerts")


if __name__ == "__main__":
    seed_database()
