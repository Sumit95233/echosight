"""Built-in SQLite3 persistence layer for EchoSight analysis jobs and items."""

from __future__ import annotations

import json
import sqlite3
from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

from app.config import settings


@contextmanager
def get_connection() -> Generator[sqlite3.Connection, None, None]:
    """Yield a sqlite3 connection with Row factory and foreign keys enabled."""
    db_path = settings.database_file
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create normalized analysis_jobs and analyzed_items tables if missing."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS analysis_jobs (
                id TEXT PRIMARY KEY,
                source_type TEXT NOT NULL,
                source_label TEXT NOT NULL,
                scrape_mode TEXT NOT NULL DEFAULT 'direct',
                total_items INTEGER NOT NULL,
                positive_count INTEGER NOT NULL,
                neutral_count INTEGER NOT NULL,
                negative_count INTEGER NOT NULL,
                avg_compound REAL NOT NULL,
                net_sentiment_score REAL NOT NULL,
                model_used TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS analyzed_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                job_id TEXT NOT NULL,
                author TEXT,
                raw_text TEXT NOT NULL,
                cleaned_text TEXT NOT NULL,
                sentiment TEXT NOT NULL,
                confidence REAL NOT NULL,
                vader_compound REAL NOT NULL,
                ml_probability REAL NOT NULL,
                emotion_tag TEXT NOT NULL,
                item_date TEXT NOT NULL,
                rating REAL,
                keywords_json TEXT NOT NULL,
                FOREIGN KEY (job_id) REFERENCES analysis_jobs(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_analyzed_items_job_id
                ON analyzed_items(job_id);
            CREATE INDEX IF NOT EXISTS idx_analysis_jobs_created_at
                ON analysis_jobs(created_at DESC);
            """
        )


def save_analysis_job(job_dict: dict[str, Any], items_list: list[dict[str, Any]]) -> None:
    """Persist an analysis job header and all analyzed items atomically."""
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO analysis_jobs (
                id,
                source_type,
                source_label,
                scrape_mode,
                total_items,
                positive_count,
                neutral_count,
                negative_count,
                avg_compound,
                net_sentiment_score,
                model_used,
                created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                job_dict["id"],
                job_dict["source_type"],
                job_dict["source_label"],
                job_dict.get("scrape_mode", "direct"),
                int(job_dict["total_items"]),
                int(job_dict["positive_count"]),
                int(job_dict["neutral_count"]),
                int(job_dict["negative_count"]),
                float(job_dict["avg_compound"]),
                float(job_dict["net_sentiment_score"]),
                job_dict.get("model_used", "hybrid_vader_sklearn"),
                job_dict["created_at"],
            ),
        )

        rows = [
            (
                job_dict["id"],
                item.get("author") or "Anonymous",
                item["raw_text"],
                item["cleaned_text"],
                item["sentiment"],
                float(item["confidence"]),
                float(item["vader_compound"]),
                float(item["ml_probability"]),
                item["emotion_tag"],
                item["item_date"],
                item.get("rating"),
                json.dumps(item.get("keywords", [])),
            )
            for item in items_list
        ]

        conn.executemany(
            """
            INSERT INTO analyzed_items (
                job_id,
                author,
                raw_text,
                cleaned_text,
                sentiment,
                confidence,
                vader_compound,
                ml_probability,
                emotion_tag,
                item_date,
                rating,
                keywords_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            rows,
        )


def get_all_jobs(limit: int = 50) -> list[dict[str, Any]]:
    """Return job summaries ordered by newest created_at timestamp first."""
    with get_connection() as conn:
        cursor = conn.execute(
            """
            SELECT
                id,
                source_type,
                source_label,
                scrape_mode,
                total_items,
                positive_count,
                neutral_count,
                negative_count,
                avg_compound,
                net_sentiment_score,
                model_used,
                created_at
            FROM analysis_jobs
            ORDER BY created_at DESC
            LIMIT ?
            """,
            (int(limit),),
        )
        return [dict(row) for row in cursor.fetchall()]


def get_job_by_id(job_id: str) -> dict[str, Any] | None:
    """Return a single job dict including its analyzed_items list, or None."""
    with get_connection() as conn:
        job_row = conn.execute(
            """
            SELECT
                id,
                source_type,
                source_label,
                scrape_mode,
                total_items,
                positive_count,
                neutral_count,
                negative_count,
                avg_compound,
                net_sentiment_score,
                model_used,
                created_at
            FROM analysis_jobs
            WHERE id = ?
            """,
            (job_id,),
        ).fetchone()
        if job_row is None:
            return None

        item_rows = conn.execute(
            """
            SELECT
                id,
                job_id,
                author,
                raw_text,
                cleaned_text,
                sentiment,
                confidence,
                vader_compound,
                ml_probability,
                emotion_tag,
                item_date,
                rating,
                keywords_json
            FROM analyzed_items
            WHERE job_id = ?
            ORDER BY item_date DESC, id ASC
            """,
            (job_id,),
        ).fetchall()

        items: list[dict[str, Any]] = []
        for row in item_rows:
            item = dict(row)
            try:
                item["keywords"] = json.loads(item.get("keywords_json") or "[]")
            except json.JSONDecodeError:
                item["keywords"] = []
            items.append(item)

        payload = dict(job_row)
        payload["items"] = items
        return payload


def delete_job(job_id: str) -> bool:
    """Delete an analysis job and cascade-delete all associated items."""
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM analysis_jobs WHERE id = ?", (job_id,))
        return cursor.rowcount > 0
