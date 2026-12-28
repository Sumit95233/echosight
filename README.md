# EchoSight — AI Sentiment Intelligence Dashboard

EchoSight is a full-stack product review and social sentiment analysis platform powered by **FastAPI**, **scikit-learn (TF-IDF + Logistic Regression)**, **SQLite**, and a **React + Vite + Recharts** analytics dashboard.

Scrape product reviews from URLs, pull public discussions from Reddit / Hacker News, paste raw feedback, or load the bundled sample dataset — then inspect sentiment KPIs, daily trends, sentiment distribution, dominant keywords, and searchable review-level predictions.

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
│   │   └── sentiment_classifier.pkl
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
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Features

- **Multi-Source Ingestion** — Analyze product page URLs (JSON-LD & DOM review parsing with SSRF protection), public social discussions (Reddit JSON & Hacker News Algolia API), pasted review batches, or the built-in sample dataset.
- **Custom NLP Pipeline** — Lightweight text normalization, negation preservation (`not good` -> `not_good`), stopword filtering, TF-IDF vectorization (unigrams + bigrams), and class-balanced Logistic Regression.
- **Rich Analytics API** — FastAPI REST endpoints returning KPI rollups, net sentiment score (`-100` to `+100`), distribution breakdown, time-series trends, keyword sentiment attribution, and review-level confidence scores.
- **Persistent History** — Automatic SQLite storage of every analysis run so you can revisit, inspect, or delete past reports from the History view.
- **Modern Dark Dashboard** — Responsive React + Recharts interface featuring interactive trend area charts, donut charts, sentiment-colored keyword bars, and a filterable, sortable, paginated reviews table.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service status, version, and ML model load state |
| `POST` | `/api/analyze` | Scrape/ingest target, run sentiment ML, persist & return analytics |
| `POST` | `/api/analyze/text` | Quick single-text sentiment prediction |
| `GET` | `/api/sample` | Instant analysis over the bundled `sample_dataset.csv` |
| `GET` | `/api/history` | List saved analysis runs from SQLite |
| `GET` | `/api/history/{id}` | Retrieve a full saved analysis run with reviews |
| `DELETE` | `/api/history/{id}` | Delete a saved analysis run |
| `POST` | `/api/model/retrain` | Retrain and hot-reload the TF-IDF sentiment classifier |

## Local Setup

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` locally (gitignored):

```env
APP_NAME=EchoSight
APP_VERSION=1.0.0
DEBUG=true
DATABASE_URL=sqlite:///./echosight.db
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MODEL_DIR=saved_models
SCRAPE_TIMEOUT=12
MAX_REVIEWS=50
```

Train the model (optional — trained artifacts are already included in `saved_models/`):

```bash
python -m app.ml.train
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

## Tech Stack

- **Backend:** Python 3.12, FastAPI, Pydantic v2, SQLAlchemy, SQLite, BeautifulSoup4, Requests
- **ML / NLP:** scikit-learn (`TfidfVectorizer`, `LogisticRegression`), pandas, NumPy
- **Frontend:** React, Vite, Recharts, Lucide React
