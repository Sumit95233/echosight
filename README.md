# EchoSight — Full-Stack Sentiment Analysis Dashboard

**EchoSight** is an end-to-end sentiment intelligence web application that scrapes product reviews or social media discussions, classifies emotional tone using a **Hybrid NLTK VADER (45%) + scikit-learn TF-IDF & Logistic Regression (55%)** ensemble, persists analysis history in **SQLite3**, and visualizes KPIs, sentiment trends, emotion tags, keyword drivers, and review breakdowns in a modern **React + Vite + Tailwind CSS + Recharts** dashboard.

## Key Features

- **4 Ingestion Modes:** Product URL scraper (JSON-LD + multi-selector DOM extraction with URL-aware fallback), Social Media tracker (live Reddit JSON + multi-platform topic fallback), Paste Text batch analyzer, and drag-and-drop CSV upload.
- **Hybrid ML Sentiment Engine:** Combines NLTK VADER compound polarity with class-balanced TF-IDF (unigram/bigram) + Logistic Regression probabilities, plus 6-tag granular emotion classification (`Joy`, `Trust`, `Neutral`, `Frustration`, `Disappointment`, `Anger`).
- **Normalized SQLite3 Persistence:** Stores every run in `analysis_jobs` and individual scored rows in `analyzed_items` with foreign-key cascade deletion.
- **Downloadable CSV Reports:** Stream formula-safe CSV exports directly from the Navbar or History page.
- **Interactive Dark SaaS Dashboard:** 5 KPI cards with Net Sentiment Score (`-100` to `+100`), toggleable Volume/Score trend chart with `y=0` reference line, donut split with emotion bars, clickable Positive/Negative keyword driver bars, and searchable/sortable/paginated reviews table.
- **Model Ops Endpoints:** Inspect persisted hold-out accuracy/F1 metrics (`model_metrics.json`) and retrain + hot-reload the classifier on demand.

## Project Structure

```text
echosight/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── routes.py
│   │   ├── scraper/
│   │   │   ├── __init__.py
│   │   │   ├── product_scraper.py
│   │   │   └── social_scraper.py
│   │   ├── ml/
│   │   │   ├── __init__.py
│   │   │   ├── preprocess.py
│   │   │   ├── train.py
│   │   │   └── analyzer.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── sentiment.py
│   │   └── database/
│   │       ├── __init__.py
│   │       └── db.py
│   ├── data/
│   │   └── sample_dataset.csv
│   ├── saved_models/
│   │   ├── tfidf_vectorizer.pkl
│   │   ├── sentiment_classifier.pkl
│   │   └── model_metrics.json
│   ├── requirements.txt
│   └── .env                 # Local only (gitignored)
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ScrapeInput.jsx
│   │   │   ├── KpiCards.jsx
│   │   │   ├── SentimentTrendChart.jsx
│   │   │   ├── SentimentPieChart.jsx
│   │   │   ├── KeywordChart.jsx
│   │   │   └── ReviewsTable.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   └── History.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

## API Endpoint Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service liveness and ML model readiness |
| `POST` | `/api/analyze/product` | Scrape product URL reviews (with optional demo fallback) and analyze |
| `POST` | `/api/analyze/social` | Scrape social media discussions (`reddit`, `x`, `instagram`) and analyze |
| `POST` | `/api/analyze/text` | Analyze a batch of pasted reviews/posts |
| `POST` | `/api/analyze/csv` | Upload a `.csv` file (`text`/`review`/`comment` column) and analyze |
| `GET` | `/api/history` | List saved `analysis_jobs` ordered newest first |
| `GET` | `/api/history/{job_id}` | Reconstruct full dashboard analytics for a saved job |
| `DELETE` | `/api/history/{job_id}` | Delete a job and cascade-remove its `analyzed_items` |
| `GET` | `/api/export/{job_id}` | Stream a downloadable CSV report for a saved job |
| `GET` | `/api/model/metrics` | Return hold-out accuracy, F1 macro, sample count, and classes |
| `POST` | `/api/model/retrain` | Retrain the TF-IDF + Logistic Regression model and hot-reload |

## Local Setup

### 1. Backend

**Windows PowerShell:**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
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
MAX_SCRAPE_ITEMS=50
```

Train the classifier (downloads NLTK corpora automatically on first run):
```bash
python -m app.ml.train
```

Start the FastAPI backend:
```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173`. Interactive API docs are available at `http://localhost:8000/docs`.

## Model Performance

Latest stratified 80/20 hold-out evaluation (`backend/saved_models/model_metrics.json`, 300 balanced rows):
- **Accuracy:** `90.00%`
- **F1 Macro:** `90.08%`
- **Classes:** `Negative`, `Neutral`, `Positive`
