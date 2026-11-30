# RecoverCare — Backend API

FastAPI backend service powering the RecoverCare post-hospital recovery platform.

## Key Capabilities

- **ML Inference**: Preprocesses patient check-in responses, adds trend indicators, and predicts recovery trajectories with class probabilities.
- **Authentication**: JWT authentication with passlib/bcrypt password hashing (`/auth/register`, `/auth/login`, `/auth/me`, `/auth/logout`).
- **Care Store**: Persistent storage for doctors, patients, recovery plans, and alert notifications.
- **Image Uploads**: Secure image upload endpoint with content-type checking and 10 MB payload limits (`/check-in/upload`).
- **Health Checks & OpenAPI**: `/health` probe and interactive OpenAPI documentation at `/docs`.

## Setup & Running

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Verify ML Artifacts

Ensure model artifacts are present in `artifacts/`:
```bash
python train_model.py
```

### 3. Run the Server

```bash
uvicorn main:app --reload --port 8001
```

Or from the project root:
```bash
uvicorn backend.main:app --reload --port 8001
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | HMAC-SHA256 JWT signing secret key | Dev default (set in production) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiration time in minutes | `480` (8 hours) |
| `CORS_ORIGINS` | Comma-separated list of allowed origins | `http://localhost:5173,http://127.0.0.1:5173` |

## File Structure

```
backend/
├── main.py              # FastAPI endpoints, CORS, lifespan, image upload, check-in inference
├── auth.py              # User authentication, JWT issuance & verification, password hashing
├── preprocessing.py     # Check-in metric parsing and rolling trend feature engineering
├── train_model.py       # Random Forest training and artifact export script
├── requirements.txt     # Python dependencies
├── care_store.json      # Primary care store JSON database
├── patient_history.json # Rolling 30-day patient metrics for trend computation
├── users.json           # User accounts and credentials
├── artifacts/           # Trained ML model weights and encoders
└── uploads/             # Patient-uploaded symptom and swelling images
```
