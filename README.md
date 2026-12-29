# EchoSight — Solaris Sentiment Intelligence & Buyer Decision Platform

> **Live App:** https://echosight-blue.vercel.app &nbsp;|&nbsp; **API Docs:** https://echosight-blue.vercel.app/docs

**EchoSight** is a fast, full-stack sentiment intelligence and **customer decision-assistant** web application that collects product reviews, social media threads, raw text, or CSV datasets — scores emotional tone using a **vectorized Hybrid ML engine (62% scikit-learn TF-IDF + Logistic Regression & 38% NLTK VADER)** — and turns raw feedback into an honest **Should You Buy This? Verdict** complete with **Buy/Signal Score (0–100)**, **Advantages (Pros)**, **Disadvantages (Cons)** with real evidence quotes, **Best For / Skip If** guidance, **Before You Decide** tips, interactive Recharts analytics, and a secure SQLite3 archive.

![React](https://img.shields.io/badge/React-18.3-FAF6F0?style=flat-square&logo=react&logoColor=0B0A09)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-E8B86D?style=flat-square&logo=fastapi&logoColor=0B0A09)
![scikit-learn](https://img.shields.io/badge/Hybrid_ML-90.0%25_Acc-2DD4A0?style=flat-square&logo=scikitlearn&logoColor=0B0A09)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-SQLite3_Local-C88A3E?style=flat-square&logo=postgresql&logoColor=FAF6F0)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-F5D799?style=flat-square&logo=tailwindcss&logoColor=0B0A09)
![CI Quality Gate](https://github.com/Sumit95233/echosight/actions/workflows/ci.yml/badge.svg)
![Uptime Monitor](https://github.com/Sumit95233/echosight/actions/workflows/keep-alive.yml/badge.svg)

---

## Visual Tour

### 1. Flagship Login & Interactive Console Preview
Velvet obsidian & champagne-gold **Solaris Noir** split layout with a whisper-soft GLSL contour wave (lazy-loaded), live status indicator (`Live`), auto-cycling 3-scenario preview (`iPhone 16 Pro` → `#AIJobs` → `CSV Batch`, pauses on hover), and one-click sandbox access without exposing credentials on screen.

![EchoSight Login Desktop](docs/screenshots/01-login-desktop.png)

### 2. Sentiment Intelligence Console & Expanded Limits (`5–200` / `1,000` CSV Rows)
Choose from **Product URL**, **Social Media**, **Paste Text**, or **Upload CSV**. Slide or type any exact limit (`5–200`), use quick batch chips (`25`, `50`, `100`, `200`), and get transparent shortfall notices whenever fewer items exist online.

![EchoSight Dashboard Hero](docs/screenshots/02-dashboard-hero.png)

### 2b. Head-to-Head Compare Mode (`Product A vs Product B`)
Pit any two **Product URLs**, **Social Topics**, **Raw Text batches**, or **Saved History Reports** side-by-side (parallel `POST /api/compare` with strict user isolation): instant **Winner Verdict**, **tug-of-war scorecard bars**, grouped Recharts comparison chart, **Where A Leads / Where B Leads** edges, shared strengths/risks, real evidence quotes, `Swap A ↔ B`, and one-click `Copy Summary`.

![EchoSight Compare Mode](docs/screenshots/09-compare-mode.png)

### 3. Smart Buyer Opinion — Should You Buy This? (Pros, Cons & Evidence)
EchoSight goes beyond raw charts to help customers decide: it computes a **Buy / Signal Score (`0–100`)**, **Action Verdict** (`Buy` / `Consider` / `Wait` / `Skip`), sample **Reliability** badge, average star rating, distinct **Advantages & Disadvantages** mined from real buyer quotes, **Best For / Skip If** lists, and actionable **Before You Decide** tips.

![EchoSight Buyer Verdict Card](docs/screenshots/03-buyer-verdict.png)

### 4. Key Metrics, Daily Stacked Bars & Sentiment Breakdown Donut
Rock-solid, non-wobbly analytics cards paired with stacked daily **Bars** (zero overlapping spaghetti), rounded Donut polarity share, and a compact 2-column **Emotion Vectors** breakdown (`Joy`, `Trust`, `Neutral`, `Frustration`, `Disappointment`, `Anger`).

![EchoSight KPIs and Charts](docs/screenshots/04-kpi-and-charts.png)

### 5. Compound Score Trajectory & Clickable Keyword Drivers
Switch the time-series chart seamlessly between **`Bars`**, **`Lines`**, and **`Score`** (daily average VADER compound curve with emerald/crimson zones). Click any **Positive** or **Negative** keyword bar to filter matching reviews instantly below.

![EchoSight Trend Score and Keyword Drivers](docs/screenshots/05-trend-score-and-keywords.png)

### 6. Searchable, Filterable & Paginated Review Explorer
Inspect every classified item with keyword highlighting, sentiment filter pills, sorting (`Newest`, `Confidence`, `Most Positive`, `Most Negative`), confidence bars, star ratings, and VADER compound scores — memoized for instant pagination across `200–1,000` records.

![EchoSight Reviews Table](docs/screenshots/06-reviews-table.png)

### 7. Analysis History Archive
Reopen any previously saved report (with Buyer Verdict dynamically reconstructed for older records too), filter by source type (`Product`, `Social`, `Text`, `CSV`), export formula-safe CSVs, or delete outdated jobs.

![EchoSight Analysis History](docs/screenshots/07-history-archive.png)

### 8. Responsive Mobile Experience (`390×844`)
Symmetric 2-line mobile typography, zero horizontal overflow, clean spacing, and accessible controls across phones and tablets.

<p align="center">
  <img src="docs/screenshots/08-mobile-login.png" alt="EchoSight Mobile Login" width="320" />
</p>

---

## End-to-End Workflow & System Architecture

```mermaid
flowchart LR
    U["User (Browser / Mobile)"] --> A["Auth Layer (scrypt + HS256 JWT)"]
    A --> INGEST

    subgraph INGEST["4 Ingestion Pipelines"]
        P1["Product URL (JSON-LD + DOM + rel=next)"]
        P2["Social Search (Paginated Reddit JSON)"]
        P3["Raw Text Batch (up to 1,000 lines)"]
        P4["CSV Upload (up to 1,000 rows, 5 MB)"]
    end

    INGEST --> S["SSRF Guard & Shortfall Tracker"]
    S --> MLENGINE

    subgraph MLENGINE["Vectorized Hybrid ML Engine"]
        M1["NLTK Clean + Lemmatize (negation-safe)"]
        M2["TF-IDF (1-2 grams) + Logistic Regression (62%)"]
        M3["NLTK VADER Compound Polarity (38%)"]
        M4["6-Tag Emotion + Keyword Extraction"]
        M1 --> M2
        M1 --> M3
        M2 --> M4
        M3 --> M4
    end

    MLENGINE --> R["Buyer Verdict Engine (recommendation.py)"]
    R --> D["SQLite3 (WAL Mode, Per-User Isolation)"]
    D --> UI["React + Vite + Recharts Dashboard"]
    D --> CSV["Formula-Safe Streaming CSV Export"]
```

### How Each Request Flows
1. **Authenticate:** Users sign up, sign in, or click **Continue with Demo Account**; the backend verifies passwords using stdlib `scrypt`, issues an HS256 `PyJWT` token, and records the session `jti` in SQLite for true server-side revocation on logout.
2. **Collect (with Honest Shortfall Handling):**
   - **Product URLs** validate against private/loopback/reserved IPs (SSRF protection), extract structured JSON-LD reviews + multi-selector DOM blocks, and follow up to 3 safe same-host `rel="next"` pages.
   - **Social Queries** query Reddit's public JSON search with `limit=100` cursor pagination (`after` token, up to 3 pages), preserving partial real posts if rate-limited.
   - Live scrapes are **never padded with fake fallback data**. If fewer items exist than requested (e.g., `requested=120`, `found=58`), the API returns `requested_items` + a clear `notice`, surfaced inside the summary card, KPI card, and toast.
   - When sites block headless requests and fallback is enabled, domain-aware templates (electronics vs. home appliances) generate up to `200` varied items across `14 / 21 / 30`-day trend windows.
3. **Score in One Vectorized Pass:** `SentimentAnalyzer.analyze_batch` runs a single `vectorizer.transform(corpus)` + `classifier.predict_proba(matrix)` call blended `62/38` with VADER compound scores, tagging one of 6 emotions and extracting top keywords.
4. **Advise the Customer:** `build_recommendation` evaluates polarity shares, net sentiment score, average star ratings, and mined aspect themes (`Battery & Charging`, `Build & Design`, `Performance & Speed`, `Value & Pricing`, `Durability & QC`, `Customer Support`, `Delivery & Packaging`, `Connectivity`, `Display/Audio/Camera`, `Setup & Ease of Use`) to return a clear verdict, `0–100` score, deduplicated customer evidence quotes, `Best For`, `Skip If`, and actionable buyer tips.
5. **Persist & Export:** Jobs save atomically in SQLite3 (WAL mode) scoped to `user_id`, and exports stream formula-injection-neutralized CSV files through authenticated Blob downloads (JWT never appears in URLs).

---

## Performance Benchmarks

Measured directly on this repository (`backend/.venv` + Vite 5 production build):

| Optimization | Before | After | Gain |
| :--- | :---: | :---: | :---: |
| **Hybrid ML Batch (`200` items)** | `148.1 ms` (per-item loop) | **`42.6 ms`** (vectorized matrix) | **`3.48×` faster** |
| **Hybrid ML Batch (`1,000` CSV rows)** | — | **`203.5 ms`** | ~`4,900` rows/sec |
| **Frontend Initial Entry JS (`index.js`)** | `177.2 kB` | **`108.55 kB`** (`38.65 kB` gzip) | **`39%` smaller** |
| **Code Splitting (Lazy Routes & WebGL)** | Eagerly bundled | `Dashboard`, `History`, `charts`, `SentimentGlobe3D` + `three` split on demand | Faster FCP/TTI |
| **SQLite Persistence** | Default rollback journal | **`WAL` mode** + `NORMAL` sync + `MEMORY` temp store + `16 MB` cache | Faster reads/writes |
| **Blocked Scraper Fallback Timeout** | `15 s` / page | `6 s` product / `7 s` Reddit | Snappier response |

---

## Hybrid ML Model Metrics

Saved evaluation metrics in [`backend/saved_models/model_metrics.json`](backend/saved_models/model_metrics.json):

| Metric | Value |
| :--- | :--- |
| **Architecture** | `Hybrid NLTK VADER (38%) + TF-IDF (1–2 grams) LogisticRegression (62%)` |
| **Training Dataset** | `350` balanced e-commerce & social samples (`backend/data/sample_dataset.csv`) |
| **Hold-Out Accuracy** | **`90.00%`** *(displayed as `ML 90%` in UI)* |
| **Macro F1 Score** | **`90.14%`** |
| **Classes** | `Negative`, `Neutral`, `Positive` |

---

## API Reference

### Public Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service liveness (`Live`) and ML model readiness |
| `GET` | `/api/model/metrics` | Accuracy, F1 macro, sample count, model architecture, and timestamp |
| `POST` | `/api/auth/signup` | Register a new account and issue a JWT session |
| `POST` | `/api/auth/login` | Authenticate with email/password and issue a JWT session |
| `POST` | `/api/auth/demo` | Start a sandboxed Demo Analyst session with seeded reports |
| `GET` | `/api/auth/email-status` | Check whether transactional reset email (`resend`/`smtp`) is configured |
| `POST` | `/api/auth/forgot-password` | Email a single-use SHA-256-hashed password reset link (anti-enumeration, 60s cooldown) |
| `POST` | `/api/auth/reset-password` | Consume reset token, update `scrypt` password, and revoke all active sessions |

### Protected Endpoints (`Authorization: Bearer <token>`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Return authenticated user profile |
| `POST` | `/api/auth/logout` | Revoke active JWT session server-side in SQLite |
| `POST` | `/api/analyze/product` | Scrape product reviews (`max_items: 5–200`) + analyze + Buyer Verdict |
| `POST` | `/api/analyze/social` | Scrape social discussions (`reddit`, `x`, `instagram`, `5–200`) + analyze |
| `POST` | `/api/analyze/text` | Batch analyze pasted lines (`1–1,000` entries) |
| `POST` | `/api/analyze/csv` | Upload `.csv` (`<= 5 MB`, `<= 1,000` rows analyzed with truncation notice) |
| `GET` | `/api/history` | List caller's saved jobs newest first (`limit: 1–200`) |
| `GET` | `/api/history/{job_id}` | Full dashboard analytics + dynamically computed Buyer Verdict |
| `DELETE` | `/api/history/{job_id}` | Delete an owned job and cascade-remove all items |
| `GET` | `/api/export/{job_id}` | Stream formula-safe downloadable CSV for an owned job |
| `POST` | `/api/model/retrain` | Retrain TF-IDF + LogisticRegression model & hot-reload in memory |

---

## Local Setup

### Prerequisites
- Python `3.11+`
- Node.js `18+` & `npm`

### 1. Backend (FastAPI + ML + SQLite3)
```powershell
# Windows PowerShell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m app.ml.train
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

```bash
# macOS / Linux
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.ml.train
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Create `backend/.env` locally (gitignored):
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
MAX_SCRAPE_ITEMS=200
JWT_SECRET_KEY=<generate-a-long-random-secret>
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=10080
DEMO_USER_NAME=Demo Analyst
DEMO_USER_EMAIL=demo@echosight.ai
DEMO_USER_PASSWORD=<set-a-strong-sandbox-password>
APP_PUBLIC_URL=https://echosight-blue.vercel.app
# Option A (Recommended on Vercel): Resend HTTPS API
# RESEND_API_KEY=re_xxxxxxxxx
# MAIL_FROM=EchoSight <onboarding@resend.dev>
# Option B: SMTP TLS (e.g., Gmail App Password)
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=you@gmail.com
# SMTP_PASSWORD=<16-char-app-password>
```

### 2. Frontend (React + Vite + Tailwind)
```bash
cd frontend
npm install
npm run dev
```

Open **`http://127.0.0.1:5173/`** in your browser (Swagger API docs at **`http://127.0.0.1:8000/docs`**). Click **Continue with Demo Account** on the login page to explore pre-seeded reports immediately.

---

## Project Structure

```text
echosight/
├── backend/
│   ├── app/
│   │   ├── api/routes.py             # Protected REST endpoints, shortfall notices, CSV export
│   │   ├── auth/                     # scrypt hashing, PyJWT tokens, SQLite session guard
│   │   ├── database/db.py            # Dual-engine Neon Postgres + SQLite3 WAL persistence
│   │   ├── ml/
│   │   │   ├── preprocess.py         # Negation-preserving NLTK cleaner & keyword extraction
│   │   │   ├── train.py              # Stratified TF-IDF + LogisticRegression training
│   │   │   ├── analyzer.py           # Vectorized hybrid batch inference & aggregation
│   │   │   ├── recommendation.py     # Buyer Verdict, pros/cons quotes, tips engine
│   │   │   └── compare.py            # Head-to-head Product/Topic winner & edge engine
│   │   ├── schemas/                  # Pydantic v2 request/response contracts
│   │   ├── scraper/
│   │   │   ├── product_scraper.py    # SSRF-safe JSON-LD/DOM scraper + appliance/tech fallback
│   │   │   └── social_scraper.py     # Cursor-paginated Reddit JSON + topic fallback
│   │   ├── config.py                 # Typed runtime settings (MAX_SCRAPE_ITEMS=200, MAX_CSV_ROWS=1000)
│   │   └── main.py                   # FastAPI lifespan bootstrap & CORS
│   ├── data/sample_dataset.csv       # 350-row balanced sentiment training corpus
│   ├── saved_models/                 # Serialized TF-IDF vectorizer, classifier & metrics JSON
│   └── requirements.txt
├── frontend/
│   ├── public/favicon.svg            # Acoustic-pulse Solaris monogram
│   └── src/
│       ├── components/
│       │   ├── BrandMark.jsx         # Custom acoustic-pulse SVG mark
│       │   ├── BuyerVerdictCard.jsx  # Buy/Skip opinion, score bar, Pros/Cons, tips
│       │   ├── KeywordChart.jsx      # Clickable horizontal keyword driver bars
│       │   ├── KpiCards.jsx          # 5-card KPI deck with shortfall count indicator
│       │   ├── Navbar.jsx            # Sticky executive header with Live status & Export
│       │   ├── ReviewsTable.jsx      # Memoized filter/search/sort/paginate table
│       │   ├── ScrapeInput.jsx       # 4-mode source tabs, 5–200 slider + numeric input + chips
│       │   ├── SentimentGlobe3D.jsx  # Lazy-loaded GLSL contour wave (Auth screen only)
│       │   ├── SentimentOrbWidget.jsx# Active summary ratio strip, shortfall banner, Copy Summary
│       │   ├── SentimentPieChart.jsx # Rounded Donut breakdown & 2-col Emotion Vectors
│       │   └── SentimentTrendChart.jsx # Bars / Lines / Score multi-mode trend chart
│       ├── context/                  # AuthContext & LanguageContext
│       ├── pages/
│       │   ├── AuthPage.jsx          # Split login with interactive Console Preview
│       │   ├── Dashboard.jsx         # Lazy-loaded analytics console
│       │   └── History.jsx           # Lazy-loaded saved jobs archive
│       ├── services/api.js           # Axios client (45s timeout, JWT header, Blob CSV)
│       └── App.jsx                   # Route lazy splitting & toast manager
├── .github/workflows/ci.yml          # Automated backend ML/auth tests & frontend build CI
├── .github/workflows/keep-alive.yml  # Free 15-min uptime monitor & serverless keep-alive
├── docs/screenshots/                 # 8 Retina cropped screenshots powering this README
├── PROGRESS.md
├── .gitignore
└── README.md
```

---

## Vercel Deployment Notes
- Deployed as a unified **Vercel Services (Beta)** project ([`vercel.json`](vercel.json)) routing `/api/*`, `/docs`, `/openapi.json`, and `/redoc` to FastAPI (`backend/main.py`) and `/*` to the Vite SPA (`frontend/`).
- Lightweight NLTK archives (`vader_lexicon.zip` + `stopwords.zip`, `125 KB` total) are bundled in `backend/nltk_data/` for fast cold starts (`~1.0 s`) with zero runtime network downloads.
- **Permanent Free Cloud Database (Neon Postgres):** Connected via Vercel Marketplace (`echosight-db`, region `iad1`, `free_v3` plan). Whenever `DATABASE_URL` / `POSTGRES_URL` is set, EchoSight automatically runs on **PostgreSQL (`psycopg3`)** with `pg_advisory_xact_lock` safe DDL, thread-local pooled socket reuse, and case-insensitive `LOWER(email)` uniqueness — so user accounts, reset links, sessions, and saved reports persist permanently across cold starts and deploys. Locally (when `DATABASE_URL` is unset), it seamlessly falls back to **SQLite3 WAL**.
- **Security Headers & SEO:** `vercel.json` enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`; `frontend/index.html`, `robots.txt`, and `sitemap.xml` ship OpenGraph/Twitter preview cards.
- **CI Quality Gate:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) compiles backend code, validates ML accuracy (`>=85%`), runs full Auth/Forgot-Password/DB tests, and verifies `npm run build` on every push & PR.

### Always-Active Free Keep-Alive & Uptime Monitoring
- **Frontend (24/7 CDN):** Vercel serves the Vite SPA globally with zero sleep downtime.
- **Automated 15-Min Health Checks:** [`.github/workflows/keep-alive.yml`](.github/workflows/keep-alive.yml) pings `/`, `/api/health`, and `/api/auth/email-status` every 15 minutes for **free** (unlimited minutes on public GitHub repos; ~2,880 req/mo, **<0.3%** of Vercel Hobby limits), checks `database: postgres` without waking Neon compute unnecessarily (preserving free CU-hours; use `/api/health?check_db=1` for an active DB ping), writes latency tables to GitHub Actions Step Summaries, and triggers email alerts if any check fails after 3 retries.
- **Custom Domain Override:** Set optional GitHub Repository Variable `APP_URL` to point the monitor at another domain.
- **Optional 5-Min Strict Cron:** GitHub Actions `cron` can drift a few minutes under load; for exact 5-minute external monitoring, add `https://echosight-blue.vercel.app/api/health` on free **UptimeRobot** or **cron-job.org**.
- **60-Day GitHub Note:** GitHub pauses scheduled workflows only if a repo has zero commits for 60 days — one click on *Enable workflow* restores it anytime.

## Security Highlights
- **Authentication:** stdlib `scrypt` password hashing, HS256 `PyJWT` tokens, server-side SQLite session revocation on logout.
- **Data Isolation:** Every history query, export, and delete enforces strict `user_id` ownership (`404` on cross-user access).
- **SSRF Defense:** Product URLs resolve DNS and reject private, loopback, link-local, multicast, and reserved IPs — including pagination `rel="next"` links.
- **CSV Formula Safety:** Exported cells neutralize leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters.
- **No Exposed Credentials:** Auth screen exposes zero hardcoded emails/passwords, and JWTs travel exclusively in `Authorization` headers (never query strings).
