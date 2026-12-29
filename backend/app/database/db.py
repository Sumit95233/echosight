"""Built-in SQLite3 persistence layer for EchoSight users, sessions, jobs, and items."""

from __future__ import annotations

import json
import sqlite3
import threading
from collections.abc import Generator
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any

from app.config import settings


_INIT_LOCK = threading.Lock()
_INITIALIZED_DB_PATH: str | None = None


def _ensure_schema_on_conn(conn: sqlite3.Connection) -> None:
    """Create tables, WAL pragmas, and idempotent migrations on an open connection."""
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            last_login_at TEXT
        );

        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            token_jti TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            revoked INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS analysis_jobs (
            id TEXT PRIMARY KEY,
            user_id TEXT,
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
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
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

        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_sessions_jti ON sessions(token_jti);
        CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_analyzed_items_job_id ON analyzed_items(job_id);
        CREATE TABLE IF NOT EXISTS password_resets (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_analysis_jobs_created_at ON analysis_jobs(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash);
        CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);
        """
    )
    cols = {
        row["name"]
        for row in conn.execute("PRAGMA table_info(analysis_jobs)").fetchall()
    }
    if "user_id" not in cols:
        conn.execute("ALTER TABLE analysis_jobs ADD COLUMN user_id TEXT;")
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_analysis_jobs_user_id ON analysis_jobs(user_id);"
    )


@contextmanager
def get_connection() -> Generator[sqlite3.Connection, None, None]:
    """Yield a sqlite3 connection with Row factory, WAL pragmas, and lazy schema init."""
    global _INITIALIZED_DB_PATH
    db_path = settings.database_file
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    conn.execute("PRAGMA cache_size = -16000;")
    db_key = str(db_path)
    if _INITIALIZED_DB_PATH != db_key or not db_path.exists():
        with _INIT_LOCK:
            if _INITIALIZED_DB_PATH != db_key or not db_path.exists():
                _ensure_schema_on_conn(conn)
                _INITIALIZED_DB_PATH = db_key
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create normalized tables and run idempotent column migrations."""
    global _INITIALIZED_DB_PATH
    with get_connection() as conn:
        _ensure_schema_on_conn(conn)
        _INITIALIZED_DB_PATH = str(settings.database_file)


# ---------------------------------------------------------------------------
# User & Session CRUD
# ---------------------------------------------------------------------------

def create_user(
    *,
    user_id: str,
    full_name: str,
    email: str,
    password_hash: str,
    role: str = "user",
) -> dict[str, Any]:
    created_at = datetime.now(timezone.utc).isoformat()
    norm_email = email.strip().lower()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO users (id, full_name, email, password_hash, role, is_active, created_at)
            VALUES (?, ?, ?, ?, ?, 1, ?)
            """,
            (user_id, full_name.strip(), norm_email, password_hash, role, created_at),
        )
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row)


def get_user_by_email(email: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ? COLLATE NOCASE",
            (email.strip().lower(),),
        ).fetchone()
        return dict(row) if row else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row) if row else None


def update_user_last_login(user_id: str) -> str:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            "UPDATE users SET last_login_at = ? WHERE id = ?",
            (now_iso, user_id),
        )
    return now_iso


def create_session(
    *,
    session_id: str,
    user_id: str,
    token_jti: str,
    expires_at: str,
) -> None:
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO sessions (id, user_id, token_jti, expires_at, revoked, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (session_id, user_id, token_jti, expires_at, created_at),
        )


def get_active_session_by_jti(token_jti: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT * FROM sessions
            WHERE token_jti = ? AND revoked = 0
            """,
            (token_jti,),
        ).fetchone()
        if row is None:
            return None
        sess = dict(row)
        try:
            exp = datetime.fromisoformat(sess["expires_at"])
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp <= datetime.now(timezone.utc):
                return None
        except ValueError:
            return None
        return sess


def revoke_session(token_jti: str) -> bool:
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE sessions SET revoked = 1 WHERE token_jti = ?",
            (token_jti,),
        )
        return cursor.rowcount > 0


def has_recent_password_reset(user_id: str, within_seconds: int = 60) -> bool:
    """Throttle duplicate reset emails for the same account within a short cooldown."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT created_at FROM password_resets
            WHERE user_id = ? AND used = 0
            ORDER BY created_at DESC
            LIMIT 1
            """,
            (user_id,),
        ).fetchone()
        if row is None:
            return False
        try:
            created = datetime.fromisoformat(row["created_at"])
            if created.tzinfo is None:
                created = created.replace(tzinfo=timezone.utc)
            return (datetime.now(timezone.utc) - created).total_seconds() < within_seconds
        except ValueError:
            return False


def create_password_reset_token(
    *,
    reset_id: str,
    user_id: str,
    token_hash: str,
    expires_at: str,
) -> None:
    """Invalidate earlier unused reset tokens for user and store a new SHA-256 hash."""
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            "UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0",
            (user_id,),
        )
        conn.execute(
            """
            INSERT INTO password_resets (id, user_id, token_hash, expires_at, used, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (reset_id, user_id, token_hash, expires_at, created_at),
        )


def get_valid_password_reset_by_hash(token_hash: str) -> dict[str, Any] | None:
    """Return an unused, unexpired password_resets row matching token_hash."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT * FROM password_resets
            WHERE token_hash = ? AND used = 0
            """,
            (token_hash,),
        ).fetchone()
        if row is None:
            return None
        record = dict(row)
        try:
            exp = datetime.fromisoformat(record["expires_at"])
            if exp.tzinfo is None:
                exp = exp.replace(tzinfo=timezone.utc)
            if exp <= datetime.now(timezone.utc):
                return None
        except ValueError:
            return None
        return record


def consume_password_reset_and_update_password(
    *,
    reset_id: str,
    user_id: str,
    new_password_hash: str,
) -> bool:
    """Atomically update user password, consume all reset tokens, and revoke all sessions."""
    with get_connection() as conn:
        updated = conn.execute(
            "UPDATE password_resets SET used = 1 WHERE id = ? AND user_id = ? AND used = 0",
            (reset_id, user_id),
        )
        if updated.rowcount == 0:
            return False
        conn.execute(
            "UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0",
            (user_id,),
        )
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (new_password_hash, user_id),
        )
        conn.execute(
            "UPDATE sessions SET revoked = 1 WHERE user_id = ? AND revoked = 0",
            (user_id,),
        )
        return True


# ---------------------------------------------------------------------------
# Analysis Jobs & Items CRUD (user-scoped when user_id is supplied)
# ---------------------------------------------------------------------------

def save_analysis_job(job_dict: dict[str, Any], items_list: list[dict[str, Any]]) -> None:
    """Persist an analysis job header and all analyzed items atomically."""
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO analysis_jobs (
                id,
                user_id,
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
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                job_dict["id"],
                job_dict.get("user_id"),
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


def get_all_jobs(limit: int = 50, user_id: str | None = None) -> list[dict[str, Any]]:
    """Return job summaries ordered newest first, scoped to user_id when provided."""
    with get_connection() as conn:
        if user_id:
            cursor = conn.execute(
                """
                SELECT
                    id, user_id, source_type, source_label, scrape_mode,
                    total_items, positive_count, neutral_count, negative_count,
                    avg_compound, net_sentiment_score, model_used, created_at
                FROM analysis_jobs
                WHERE user_id = ?
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (user_id, int(limit)),
            )
        else:
            cursor = conn.execute(
                """
                SELECT
                    id, user_id, source_type, source_label, scrape_mode,
                    total_items, positive_count, neutral_count, negative_count,
                    avg_compound, net_sentiment_score, model_used, created_at
                FROM analysis_jobs
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (int(limit),),
            )
        return [dict(row) for row in cursor.fetchall()]


def count_user_jobs(user_id: str) -> int:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM analysis_jobs WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        return int(row["cnt"]) if row else 0


def get_job_by_id(job_id: str, user_id: str | None = None) -> dict[str, Any] | None:
    """Return a single job dict including its analyzed_items list, checking ownership."""
    with get_connection() as conn:
        if user_id:
            job_row = conn.execute(
                """
                SELECT
                    id, user_id, source_type, source_label, scrape_mode,
                    total_items, positive_count, neutral_count, negative_count,
                    avg_compound, net_sentiment_score, model_used, created_at
                FROM analysis_jobs
                WHERE id = ? AND user_id = ?
                """,
                (job_id, user_id),
            ).fetchone()
        else:
            job_row = conn.execute(
                """
                SELECT
                    id, user_id, source_type, source_label, scrape_mode,
                    total_items, positive_count, neutral_count, negative_count,
                    avg_compound, net_sentiment_score, model_used, created_at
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
                id, job_id, author, raw_text, cleaned_text, sentiment,
                confidence, vader_compound, ml_probability, emotion_tag,
                item_date, rating, keywords_json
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


def delete_job(job_id: str, user_id: str | None = None) -> bool:
    """Delete an analysis job (scoped to user_id when supplied) and cascade items."""
    with get_connection() as conn:
        if user_id:
            cursor = conn.execute(
                "DELETE FROM analysis_jobs WHERE id = ? AND user_id = ?",
                (job_id, user_id),
            )
        else:
            cursor = conn.execute("DELETE FROM analysis_jobs WHERE id = ?", (job_id,))
        return cursor.rowcount > 0
