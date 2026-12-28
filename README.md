# EchoSight — 3D Authenticated Sentiment Analysis Dashboard

**EchoSight** is a production-ready, full-stack sentiment intelligence platform featuring **JWT + scrypt authentication**, **interactive Three.js 3D polarity visualizations**, **Framer Motion** transitions, a **Hybrid NLTK VADER (45%) + scikit-learn TF-IDF & Logistic Regression (55%)** ML engine, **SQLite3** session & job persistence, and a **React + Vite + Tailwind CSS + Recharts** analytics dashboard.

## Highlights

- **Complete Authentication & Session Security:** Sign Up, Login, Logout, and **1-Click Demo Login** (`demo@echosight.ai`), backed by stdlib `scrypt` password hashing, HS256 `PyJWT` tokens, server-side SQLite `sessions` revocation, per-user job ownership isolation, and authenticated Blob CSV downloads.
- **Interactive 3D Telemetry UI:** GPU-efficient Three.js geodesic sentiment orb (`Scene3D`) with sentiment-reactive glow, orbital polarity rings, particle starfield, mouse parallax, visibility pause, `prefers-reduced-motion` support, and graceful non-WebGL fallback.
- **4 Multi-Mode Ingestion Pipelines:** Product URL scraper (JSON-LD + multi-selector DOM + SSRF guard + URL-slug fallback), Social Media tracker (live Reddit JSON + multi-platform fallback), Paste Text batch analyzer, and drag-and-drop CSV upload.
- **Hybrid ML & Emotion Analytics:** Combines NLTK VADER polarity with TF-IDF (unigram/bigram) + Logistic Regression (`90.00%` eval accuracy, `90.08%` F1 macro), 6-tag emotion attribution (`Joy`, `Trust`, `Neutral`, `Frustration`, `Disappointment`, `Anger`), chronological trends, and topic-filtered keyword driver bars.
- **Polished Dark Telemetry UX:** Semantic CSS design tokens, glassmorphic cards with 3D perspective tilt (`TiltCard`), rolling `tabular-nums` KPI counters, skeleton loaders, toast notifications, responsive 12-column grid, and WCAG 2.1 AA ARIA labels.

## Demo Login Credentials

- **Email:** `demo@echosight.ai`
- **Password:** `EchoSight@2026!`
- *(Or simply click **"1-Click Demo Login"** on the login page to enter the pre-seeded sandbox.)*

## API Endpoints

### Public
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service liveness and ML model readiness |
| `GET` | `/api/model/metrics` | Hold-out accuracy, F1 macro, sample count, and classes |
| `POST` | `/api/auth/signup` | Register a new account and return a JWT session |
| `POST` | `/api/auth/login` | Authenticate with email/password and return a JWT session |
| `POST` | `/api/auth/demo` | 1-click Demo Analyst login with seeded sample reports |

### Protected (`Authorization: Bearer <token>`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/auth/me` | Return current authenticated user profile |
| `POST` | `/api/auth/logout` | Revoke active JWT session server-side in SQLite |
| `POST` | `/api/analyze/product` | Scrape product URL reviews (with optional fallback) & analyze |
| `POST` | `/api/analyze/social` | Scrape social discussions (`reddit`, `x`, `instagram`) & analyze |
| `POST` | `/api/analyze/text` | Batch analyze manually pasted reviews/posts |
| `POST` | `/api/analyze/csv` | Upload a `.csv` file (`text`/`review`/`comment` column) & analyze |
| `GET` | `/api/history` | List caller's saved `analysis_jobs` newest first |
| `GET` | `/api/history/{job_id}` | Reconstruct full dashboard analytics for an owned job |
| `DELETE` | `/api/history/{job_id}` | Delete an owned job and cascade-remove its `analyzed_items` |
| `GET` | `/api/export/{job_id}` | Stream formula-safe CSV report for an owned job |
| `POST` | `/api/model/retrain` | Retrain TF-IDF + Logistic Regression & hot-reload in memory |

## Local Setup

### 1. Backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1      # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m app.ml.train
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Configure `backend/.env` locally (gitignored):
```env
APP_NAME=EchoSight
APP_ENV=development
HOST=0.0.0.0
PORT=8000
DATABASE_PATH=./echosight.db
MODEL_DIR=./saved_models
DATA_PATH=./data/sample_dataset.csv
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SCRAPE_TIMEOUT=15
MAX_SCRAPE_ITEMS=50
JWT_SECRET_KEY=<generate-a-long-random-secret>
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=10080
DEMO_USER_NAME=Demo Analyst
DEMO_USER_EMAIL=demo@echosight.ai
DEMO_USER_PASSWORD=EchoSight@2026!
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` (Swagger docs at `http://127.0.0.1:8000/docs`).
