# RecoverCare

> **Post-Hospital Recovery Management & Early-Warning System**

RecoverCare is a full-stack healthcare SaaS platform that enables healthcare professionals to monitor patients' post-operative recovery trajectories in real time. Patients submit daily check-ins through a guided mobile-first interface; a trained Random Forest ML model classifies each check-in into a recovery trajectory and flags anomalies — giving clinicians a data-driven early-warning signal.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Repository Structure](#repository-structure)
3. [Data Flow](#data-flow)
4. [ML Model](#ml-model)
5. [Backend (FastAPI)](#backend-fastapi)
6. [Frontend (React + Vite)](#frontend-react--vite)
7. [Authentication](#authentication)
8. [Quick Start](#quick-start)
9. [Environment Variables](#environment-variables)
10. [Production Deployment Notes](#production-deployment-notes)
11. [API Reference](#api-reference)

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Browser / Mobile                             │
│                                                                      │
│   ┌───────────────────┐          ┌───────────────────┐              │
│   │  Professional     │          │  Patient Portal   │              │
│   │  Portal (/app)    │          │  (/patient)       │              │
│   │                   │          │                   │              │
│   │ Dashboard         │          │ Dashboard         │              │
│   │ Patients list     │          │ Daily Check-in    │              │
│   │ Recovery          │          │ (4-step wizard)   │              │
│   │ Intelligence      │          │                   │              │
│   │ Alerts            │          │                   │              │
│   │ Create Plan       │          │                   │              │
│   └────────┬──────────┘          └────────┬──────────┘              │
│            │  React + Vite + Tailwind CSS  │                        │
└────────────┼──────────────────────────────┼────────────────────────┘
             │     Vite /api proxy           │
             ▼                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│                      FastAPI Backend (Python)                        │
│                                                                      │
│  POST /auth/register   POST /auth/login    GET /auth/me             │
│  GET  /care            POST /patients      GET /patients/{id}       │
│  POST /check-in        POST /check-in/upload                        │
│  GET  /model/features  GET /health                                  │
│                                                                     │
│  ┌─────────────────┐   ┌──────────────┐   ┌────────────────────┐    │
│  │ auth.py         │   │ main.py      │   │ preprocessing.py   │    │
│  │ bcrypt + JWT    │   │ FastAPI app  │   │ Feature engineering│    │
│  └─────────────────┘   └──────┬───────┘   └────────────────────┘    │
│                               │                                     │
│                               ▼                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │ ML Inference Layer                                          │    │
│  │                                                             │    │
│  │  best_rf.pkl   scaler.pkl   label_encoder.pkl   ohe.pkl     │    │
│  │  (Random Forest Classifier — 300 estimators)                │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  File Storage (JSON — swap for PostgreSQL in production)            │
│  care_store.json  ·  patient_history.json  ·  users.json           │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Repository Structure

```
SE project/
├── README.md                    ← This file
│
├── model/
│   ├── README.md
│   ├── model.ipynb              ← Training notebook (EDA + model selection)
│   ├── best_rf.pkl              ← Trained Random Forest (copied to backend/artifacts/)
│   ├── cleaned_dataset.csv      ← Pre-processed dataset used for training
│   └── synthetic_recovery_dataset (1).csv  ← Raw synthetic dataset
│
├── backend/
│   ├── main.py                  ← FastAPI application (all endpoints)
│   ├── auth.py                  ← JWT + bcrypt authentication utilities
│   ├── preprocessing.py         ← Feature engineering for check-in → model input
│   ├── train_model.py           ← Retrain model and save artifacts
│   ├── requirements.txt
│   ├── care_store.json          ← Persisted doctor/patient/alert data (auto-created)
│   ├── patient_history.json     ← Per-patient rolling 30-day metric history (auto-created)
│   ├── users.json               ← User accounts (auto-created on first register)
│   ├── artifacts/               ← ML model artifacts (produced by train_model.py)
│   │   ├── best_rf.pkl
│   │   ├── scaler.pkl
│   │   ├── label_encoder.pkl
│   │   ├── ohe.pkl
│   │   └── feature_columns.json
│   └── uploads/                 ← Patient-uploaded symptom/swelling images
│
└── frontend/
    ├── README.md
    ├── package.json
    ├── vite.config.js           ← Dev proxy: /api → http://127.0.0.1:8001
    ├── index.html
    └── src/
        ├── App.jsx              ← Route definitions
        ├── main.jsx
        ├── index.css
        ├── components/
        │   ├── Logo.jsx
        │   ├── ProtectedRoute.jsx
        │   └── StatusBadge.jsx
        ├── contexts/
        │   ├── AuthContext.jsx  ← Auth state + actions
        │   └── CareContext.jsx  ← Patient/doctor/alert data + refresh
        ├── lib/
        │   ├── authApi.js       ← Fetch calls to /auth/* endpoints (JWT)
        │   ├── careApi.js       ← Fetch calls to /care, /patients
        │   └── checkInApi.js    ← Fetch calls to /check-in
        └── pages/
            ├── Landing.jsx
            ├── Login.jsx
            ├── professional/
            │   ├── ProfessionalLayout.jsx
            │   ├── Dashboard.jsx
            │   ├── Patients.jsx
            │   ├── CreatePlan.jsx        ← 5-step wizard → POST /patients
            │   ├── RecoveryIntelligence.jsx ← Real ML data + anomaly detection
            │   └── Alerts.jsx
            └── patient/
                ├── PatientLayout.jsx
                ├── Dashboard.jsx         ← Dynamic status card from ML
                └── CheckIn.jsx          ← 4-step wizard → POST /check-in
```

---

## Data Flow

### 1. Patient Daily Check-in Flow

```
Patient fills 4-step wizard
  Step 1: General (feeling, pain, energy — sliders 0-10)
  Step 2: Activities (medications, exercises, sleep)
  Step 3: Recovery-type-specific variables (Knee ROM, wound, etc.)
  Step 4: Symptoms (temperature, new symptoms, optional photo upload)
        │
        ▼
Optional image upload
  POST /api/check-in/upload  →  backend saves to uploads/
  Returns { url: "/api/uploads/<filename>" }
        │
        ▼
Check-in payload submitted
  POST /api/check-in
  Payload: patient_id, surgery_type, recovery_day, feeling, pain, energy,
           meds_taken, exercises_done, sleep, specific_values,
           temperature_celsius, symptoms, note, image URLs
        │
        ▼
Backend: preprocessing.py
  map_checkin_to_metrics()     → Convert form answers to numeric metrics
    pain, mobility, exercise_adherence, sleep_hours, fatigue,
    medication_adherence, recovery_day
  compute_change_and_trend()   → Add δ and 3-day trend features
    pain_change, mobility_change, ..._trend_3d
  build_feature_row()          → One-hot encode surgery_type, align to
                                  feature_columns.json
        │
        ▼
ML Inference
  scaler.transform(feature_row)
  model.predict() → trajectory index
  model.predict_proba() → class probabilities
  label_encoder.inverse_transform() → trajectory label
    Labels: "Normal" | "On Track" | "Delayed" | "Concerning"
        │
        ▼
Backend stores results
  patient_history.json  ← append current_metrics (rolling 30 days)
  care_store.json       ← update patient.status, .score, .mlInsight,
                           .history, .latest_prediction
    latest_prediction includes:
      trajectory, confidence, probabilities,
      metric_deltas (for anomaly UI), current_metrics, fever_alert
        │
        ▼
Response to frontend: PredictionResponse
  { trajectory, confidence, probabilities, fever_alert,
    temperature_celsius, metrics_used, check_in_id, submitted_at }
        │
        ▼
Frontend shows result
  Patient: trajectory label + confidence + fever warning
  Care context refreshed → Professional dashboard updated automatically
```

### 2. Professional View — Recovery Intelligence

```
GET /api/care
  Returns { doctor, patients: [...], alerts: [...] }
        │
        ▼
CareContext distributes data to all views
        │
        ▼
RecoveryIntelligence.jsx
  Reads patient.latest_prediction.metric_deltas
  Derives real anomaly signals (pain ↑, mobility ↓, adherence ↓)
  Shows real confidence % from ML model
  Shows "No anomaly" when all metrics within expected range
```

### 3. Professional Create Plan Flow

```
5-step wizard in CreatePlan.jsx
  Step 1: Select patient (from care store)
  Step 2: Select recovery type → auto-loads variable template
  Step 3: Configure monitoring variables (enable/disable, frequency)
  Step 4: Set duration + check-in frequency
  Step 5: Review
        │
        ▼
POST /api/patients
  Payload: name, age, recovery_type, duration, doctor_id,
           medications, exercises, next_appointment
  Creates patient record in care_store.json
        │
        ▼
CareContext.refresh() → re-fetches GET /api/care
Patient immediately visible in dashboard + patients list
```

---

## ML Model

| Property | Value |
|----------|-------|
| Algorithm | Random Forest Classifier (scikit-learn) |
| Estimators | 300 |
| Features | ~17 (numeric metrics + OHE surgery type + δ + 3-day trend) |
| Output classes | Normal, On Track, Delayed, Concerning |
| Class weights | `{0:1, 1:1, 2:4}` (upweights Concerning class) |
| Dataset | ~50,000 synthetic recovery records across 4 surgery types |
| Train/Val/Test split | 60% / 20% / 20% |
| Artifacts | `best_rf.pkl`, `scaler.pkl`, `label_encoder.pkl`, `ohe.pkl`, `feature_columns.json` |

### Feature Engineering (`preprocessing.py`)

Raw check-in answers are mapped to numeric features:

| Raw input | Feature | Mapping |
|-----------|---------|---------|
| Pain slider (0-10) | `pain` | Direct |
| Mobility ROM | `mobility` | /10 if ≤10 |
| Medications | `medication_adherence` | Yes=100, Partial=50, No=0 |
| Exercises | `exercise_adherence` | Completed=100, Partial=50, Not=0 |
| Sleep quality | `sleep_hours` | VeryPoor=4 … VeryGood=8 |
| Energy (10-x) | `fatigue` | Inverted |
| Surgery type | `surgery_type_*` | One-hot encoded (4 columns) |
| vs. yesterday | `*_change` | Δ from previous day |
| 3-day window | `*_trend_3d` | (last - first) / window |

### Retraining

```bash
cd backend
python train_model.py
# Artifacts saved to backend/artifacts/
```

---

## Backend (FastAPI)

**Entry point:** `backend/main.py`  
**Run:** `uvicorn main:app --reload --port 8001`

### Key modules

| Module | Responsibility |
|--------|---------------|
| `main.py` | Route definitions, ML inference orchestration, file I/O |
| `auth.py` | bcrypt hashing, JWT creation/validation, user store |
| `preprocessing.py` | Check-in payload → ML feature vector |
| `train_model.py` | Offline training script |

### Storage (JSON file-based — development)

| File | Contents |
|------|---------|
| `care_store.json` | `{ doctor, patients[], alerts[] }` |
| `patient_history.json` | `{ [patient_id]: [metrics][] }` (rolling 30) |
| `users.json` | `[{ id, role, name, email, password_hash, ... }]` |

> **Production note:** Replace JSON file storage with PostgreSQL + SQLAlchemy.  
> The schema maps directly: `care_store.patients` → `patients` table,  
> `patient_history` → `patient_metrics` table, `users` → `users` table.

---

## Frontend (React + Vite)

**Start dev server:** `cd frontend && npm install && npm run dev`  
**Build:** `npm run build`

### Key conventions

- All backend calls go through `src/lib/authApi.js`, `careApi.js`, `checkInApi.js`
- `CareContext` polls `GET /api/care` on mount and after each check-in; all pages read from it
- `AuthContext` reads the JWT from storage on mount via `GET /api/auth/me`; all protected pages receive the user via `useAuth()`
- Vite dev proxy rewrites `/api/*` → `http://127.0.0.1:8001/*` (configured in `vite.config.js`)

### Routing

| Path | Component | Role | Description |
|------|-----------|------|-------------|
| `/` | Landing.jsx | Public | Marketing landing page |
| `/login` | Login.jsx | Public | Sign in & registration |
| `/app` | ProfessionalLayout | `professional` | Doctor/Admin dashboard shell |
| `/app/patients` | Patients.jsx | `professional` | Scoped patient cohort list |
| `/app/plans/new` | CreatePlan.jsx | `professional` | 5-step recovery plan wizard |
| `/app/patients/:id/intelligence` | RecoveryIntelligence.jsx | `professional` | ML feature importance & anomaly breakdown |
| `/app/alerts` | Alerts.jsx | `professional` | Rule-based & ML complication alerts |
| `/app/appointments` | Appointments.jsx | `professional` | Schedule & track follow-up visits |
| `/app/analytics` | Analytics.jsx | `professional` | Per-patient recovery analytics & cohort benchmarks |
| `/app/settings` | Settings.jsx | `professional` | Clinical alert thresholds & model settings |
| `/patient` | PatientLayout | `patient` | Patient portal shell |
| `/patient/check-in` | CheckIn.jsx | `patient` | Daily check-in form + image upload |
| `/patient/history` | History.jsx | `patient` | Longitudinal recovery score curves & trends |
| `/patient/appointments` | Appointments.jsx | `patient` | Upcoming clinic visit details & emergency phone |

---

## Authentication

RecoverCare uses **JWT Bearer tokens** issued by the FastAPI backend.

### Flow

```
Client → POST /auth/register or /auth/login
Backend → bcrypt verifies password → issues JWT (HS256, 8h TTL)
Client stores token in:
  sessionStorage (default)
  localStorage   (if "Remember me" checked)
Subsequent requests → Authorization: Bearer <token>
GET /auth/me → validates token → returns user
POST /auth/logout → client discards token
```

### Security notes

- Passwords are **never** handled client-side — only sent over HTTPS to the backend
- `SECRET_KEY` **must** be set as an environment variable in production (see below)
- For server-side token revocation, add a token blocklist (Redis is recommended)
- CORS origins are configured via `CORS_ORIGINS` env var (not hardcoded)

---

## Role-Based Access Control & Seeded Accounts

The application provides **Field-Scoped Clinician Access** and **Full Administrator Access**. All seed accounts share the default password: `Password123!`

### Administrator Account (Full System Access)
The Administrator can view **all patients** across every surgical department, toggle cohort scopes, and manage global settings.

| Role | Name | Email | Password | Scope |
|------|------|-------|----------|-------|
| **Hospital Admin / CMO** | Dr. Arthur Pendelton | `admin@recovercare.local` | `Password123!` | **All Surgical Fields** (12 patients) |

### Specialized Field Doctors
Specialized clinicians **only see patients corresponding to their surgical field** (e.g. CABG doctor only views CABG patients, alerts, appointments, and analytics):

| Surgical Field | Attending Doctor | Email | Password | Assigned Cohort |
|----------------|------------------|-------|----------|-----------------|
| **CABG** | Dr. Marcus Vance | `dr.vance@recovercare.local` | `Password123!` | 3 CABG Patients (Robert, James, David) |
| **Appendectomy** | Dr. Sarah Jenkins | `dr.jenkins@recovercare.local` | `Password123!` | 3 Appendectomy Patients (Liam, Olivia, Ethan) |
| **C-Section** | Dr. Elena Rostova | `dr.rostova@recovercare.local` | `Password123!` | 3 C-Section Patients (Sophia, Emily, Maya) |
| **Knee Replacement** | Dr. Daksh Patel | `dr.patel@recovercare.local` | `Password123!` | 3 Knee Replacement Patients (Shivam, Emma, Lucas) |

### Seeded Patient Accounts
Patients can log in to check in, view recovery history, and track appointments:

| Surgery Field | Patient Name | Email | Password |
|---------------|--------------|-------|----------|
| **CABG** | Robert Chen | `robert.chen@patient.local` | `Password123!` |
| **CABG** | James Walker | `james.walker@patient.local` | `Password123!` |
| **CABG** | David Brown | `david.brown@patient.local` | `Password123!` |
| **Appendectomy** | Liam Miller | `liam.miller@patient.local` | `Password123!` |
| **Appendectomy** | Olivia Davis | `olivia.davis@patient.local` | `Password123!` |
| **Appendectomy** | Ethan Wilson | `ethan.wilson@patient.local` | `Password123!` |
| **C-Section** | Sophia Martinez | `sophia.martinez@patient.local` | `Password123!` |
| **C-Section** | Emily Taylor | `emily.taylor@patient.local` | `Password123!` |
| **C-Section** | Maya Anderson | `maya.anderson@patient.local` | `Password123!` |
| **Knee Replacement** | Shivam Sharma | `shivam.sharma@patient.local` | `Password123!` |
| **Knee Replacement** | Emma White | `emma.white@patient.local` | `Password123!` |
| **Knee Replacement** | Lucas Harris | `lucas.harris@patient.local` | `Password123!` |

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- `pip` / `npm`

### 1. Train the model (first time only)

```bash
cd "SE project/backend"
pip install -r requirements.txt
python train_model.py
# → Artifacts saved to backend/artifacts/
```

### 2. Start the backend

```bash
cd "SE project/backend"
uvicorn main:app --reload --port 8001
# API docs: http://127.0.0.1:8001/docs
```

### 3. Start the frontend

```bash
cd "SE project/frontend"
npm install
npm run dev
# → http://localhost:5173
```

### 4. Temporary Accounts (Pre-seeded)

The database comes pre-seeded with **4 Doctors** (1 per surgery type) and **12 Patients** (3 per doctor). All accounts share the password: `Password123!`

#### Doctors (Healthcare Professional tab)

| Doctor | Surgery Specialty | Email | Password |
|---|---|---|---|
| **Dr. Sarah Jenkins** | Appendectomy | `dr.jenkins@recovercare.local` | `Password123!` |
| **Dr. Elena Rostova** | C-Section | `dr.rostova@recovercare.local` | `Password123!` |
| **Dr. Marcus Vance** | CABG | `dr.vance@recovercare.local` | `Password123!` |
| **Dr. Daksh Patel** | Knee Replacement | `dr.patel@recovercare.local` | `Password123!` |

#### Patients (Patient tab)

| Patient | Assigned Procedure | Attending Doctor | Email | Status |
|---|---|---|---|---|
| **Liam Miller** | Appendectomy | Dr. Sarah Jenkins | `liam.miller@patient.local` | On Track |
| **Olivia Davis** | Appendectomy | Dr. Sarah Jenkins | `olivia.davis@patient.local` | Delayed |
| **Ethan Wilson** | Appendectomy | Dr. Sarah Jenkins | `ethan.wilson@patient.local` | Concerning (Fever) |
| **Sophia Martinez** | C-Section | Dr. Elena Rostova | `sophia.martinez@patient.local` | On Track |
| **Emily Taylor** | C-Section | Dr. Elena Rostova | `emily.taylor@patient.local` | On Track |
| **Maya Anderson** | C-Section | Dr. Elena Rostova | `maya.anderson@patient.local` | Delayed |
| **Robert Chen** | CABG | Dr. Marcus Vance | `robert.chen@patient.local` | On Track |
| **James Walker** | CABG | Dr. Marcus Vance | `james.walker@patient.local` | Concerning (Shortness of breath) |
| **David Brown** | CABG | Dr. Marcus Vance | `david.brown@patient.local` | On Track |
| **Shivam Sharma** | Knee Replacement | Dr. Daksh Patel | `shivam.sharma@patient.local` | On Track |
| **Emma White** | Knee Replacement | Dr. Daksh Patel | `emma.white@patient.local` | Delayed |
| **Lucas Harris** | Knee Replacement | Dr. Daksh Patel | `lucas.harris@patient.local` | On Track |

*You can also re-seed or reset accounts at any time with `python backend/seed_data.py`.*

---

## Environment Variables

### Backend

| Variable | Default | Description |
|----------|---------|-------------|
| `SECRET_KEY` | dev placeholder | **Required in production.** HMAC-SHA256 signing key for JWTs |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `480` | JWT validity window (minutes) |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated list of allowed origins |

Create a `backend/.env` file (never commit it):

```env
SECRET_KEY=your-long-random-secret-here
ACCESS_TOKEN_EXPIRE_MINUTES=480
CORS_ORIGINS=https://your-frontend-domain.com
```

Load it with `python-dotenv` or your deployment platform's secrets manager.

### Frontend

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `/api` (Vite proxy) | Full backend URL for production builds |

Create a `frontend/.env.production`:

```env
VITE_API_URL=https://your-api-domain.com
```

---

## Production Deployment Notes

### Backend

1. **Secret key** — Generate with `python -c "import secrets; print(secrets.token_hex(32))"`
2. **Database** — Replace JSON file storage with PostgreSQL:
   - `users.json` → `users` table
   - `care_store.json` → `doctors`, `patients`, `alerts` tables
   - `patient_history.json` → `patient_metrics` table
3. **File uploads** — Move `uploads/` to S3-compatible object storage; return signed URLs
4. **HTTPS** — Terminate TLS at your reverse proxy (Nginx / Caddy) or load balancer
5. **Process manager** — Run with `gunicorn -k uvicorn.workers.UvicornWorker main:app`
6. **ML artifacts** — Consider model versioning (MLflow) for future retraining workflows
7. **Token revocation** — Add Redis-backed JWT blocklist for production logout

### Frontend

1. Run `npm run build` → outputs to `frontend/dist/`
2. Serve `dist/` as a static site (Nginx, Vercel, Netlify, Firebase Hosting)
3. Set `VITE_API_URL` to the backend's production URL
4. Configure your static host to redirect all routes to `index.html` (SPA fallback)

---

## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | ✗ | Liveness probe |
| `POST` | `/auth/register` | ✗ | Create account, returns JWT |
| `POST` | `/auth/login` | ✗ | Authenticate, returns JWT |
| `GET` | `/auth/me` | ✓ | Current user from token |
| `POST` | `/auth/logout` | ✓ | Stateless logout hint |
| `GET` | `/care` | ✗ | All care data (doctor + patients + alerts) |
| `POST` | `/patients` | ✗ | Create patient from recovery plan |
| `GET` | `/patients/{id}` | ✗ | Single patient record |
| `GET` | `/model/features` | ✗ | Feature list + surgery types |
| `POST` | `/check-in` | ✗ | Submit check-in → ML inference → returns trajectory |
| `POST` | `/check-in/upload` | ✗ | Upload symptom/swelling image (max 10 MB) |
| `GET` | `/uploads/{filename}` | ✗ | Retrieve uploaded image |

> Interactive API documentation is available at `http://127.0.0.1:8001/docs` when the backend is running.

---

## Development Notes

- **ML labels** from the model are decision-support indicators only. The UI displays a disclaimer on every inference result.
- The `bg-warning` and `bg-danger` Tailwind classes reference custom tokens defined in `tailwind.config.js`.
- The frontend's `CareContext` does not poll continuously — call `refresh()` after mutations (check-in submission, plan creation) to update all views.
