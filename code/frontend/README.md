# RecoverCare — Frontend Application

A React + Vite + Tailwind frontend for RecoverCare, built to the Clinical Teal design system (Clinical Teal palette, Inter type scale, rounded-2xl cards).

## Getting Started

```bash
npm install
npm run dev
```

Then open `http://localhost:5173`.

For production builds:
```bash
npm run build
npm run preview
```

## Features & Integration

- **Production Authentication** (`src/contexts/AuthContext.jsx` + `src/lib/authApi.js`)
  - Real backend JWT authentication communicating with FastAPI (`/auth/register`, `/auth/login`, `/auth/me`, `/auth/logout`)
  - Server-side bcrypt hashing (passwords never hashed client-side)
  - Role-based login and signup (Healthcare Professional vs. Patient)
  - Session persistence (`localStorage` for "Remember Me", `sessionStorage` otherwise)
  - Role-based protected routes (`src/components/ProtectedRoute.jsx`)

- **Healthcare Professional Portal** (`/app/...`)
  - **Overview Dashboard**: Active patient counts, on-track vs. delayed metrics, anomaly counts.
  - **Patients List**: Search by name, filter by status and surgery type, sort by name/score/recovery day.
  - **Create Recovery Plan**: 5-step wizard that persists newly configured recovery plans and schedules directly to the backend (`POST /patients`).
  - **Recovery Intelligence**: Live trajectory classification, real ML model confidence percentages, and data-driven anomaly detection based on metric deltas.
  - **Alerts**: Clinical alerts prioritized by severity (High, Medium, Low) and categorization (Anomalies, Adherence, Rule-based).

- **Patient Recovery Portal** (`/patient/...`)
  - **Dynamic Dashboard**: Recovery status badge ("On Track", "Delayed", "Needs Attention") dynamically derived from real ML predictions, daily tasks, medication schedule, and 14-day trajectory chart.
  - **Daily Check-In Flow**: 4-step wizard collecting general recovery scores (pain, mobility, fatigue), procedure-specific monitoring metrics, symptom screening, and photo uploads with automatic backend image storage.

- **Backend Proxy & Environment**
  - Dev server proxies `/api` requests to the FastAPI backend (`http://127.0.0.1:8001`) via `vite.config.js`.
  - Set `VITE_API_URL` in `.env.production` when deploying frontend to static hosting.

## Project Structure

```
src/
  components/       Shared UI (StatusBadge, Logo, ProtectedRoute)
  contexts/         AuthContext, CareContext
  lib/              authApi.js (JWT auth client), careApi.js (care & plans), checkInApi.js (inference & uploads)
  pages/
    Landing.jsx     Product landing page & feature overview
    Login.jsx       Unified authentication page with role switcher
    professional/   Dashboard, Patients, CreatePlan, RecoveryIntelligence, Alerts, Layout
    patient/        Dashboard, CheckIn, Layout
```
