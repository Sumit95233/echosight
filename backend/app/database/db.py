"""Dual-engine persistence layer (Neon PostgreSQL in prod, SQLite3 WAL locally)."""

from __future__ import annotations

import json
import sqlite3
import threading
from collections.abc import Generator
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any

from app.config import settings

import time as _time

_INIT_LOCK = threading.Lock()
_INITIALIZED_DB_KEY: str | None = None
_PG_LOCAL = threading.local()
_PG_MAX_IDLE_SECONDS = 120.0


def _is_pg() -> bool:
    return settings.use_postgres


def _q(sql: str) -> str:
    """Convert sqlite '?' placeholders to psycopg '%s' when running on PostgreSQL."""
    return sql.replace("?", "%s") if _is_pg() else sql


def _execute(conn: Any, sql: str, params: tuple[Any, ...] = ()) -> Any:
    if _is_pg():
        cur = conn.cursor()
        cur.execute(_q(sql), params)
        return cur
    return conn.execute(sql, params)


def _executemany(conn: Any, sql: str, rows: list[tuple[Any, ...]]) -> None:
    if not rows:
        return
    if _is_pg():
        with conn.cursor() as cur:
            cur.executemany(_q(sql), rows)
    else:
        conn.executemany(sql, rows)


def _ensure_sqlite_schema(conn: sqlite3.Connection) -> None:
    """Create SQLite tables, WAL pragmas, and idempotent migrations."""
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

        CREATE TABLE IF NOT EXISTS password_resets (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_sessions_jti ON sessions(token_jti);
        CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_analyzed_items_job_id ON analyzed_items(job_id);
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


def _ensure_postgres_schema(conn: Any) -> None:
    """Create PostgreSQL tables & indexes idempotently with an advisory lock."""
    statements = [
        "SELECT pg_advisory_xact_lock(928374651)",
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'user',
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            last_login_at TEXT
        )
        """,
        "CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email))",
        """
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_jti TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            revoked INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS analysis_jobs (
            id TEXT PRIMARY KEY,
            user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
            source_type TEXT NOT NULL,
            source_label TEXT NOT NULL,
            scrape_mode TEXT NOT NULL DEFAULT 'direct',
            total_items INTEGER NOT NULL,
            positive_count INTEGER NOT NULL,
            neutral_count INTEGER NOT NULL,
            negative_count INTEGER NOT NULL,
            avg_compound DOUBLE PRECISION NOT NULL,
            net_sentiment_score DOUBLE PRECISION NOT NULL,
            model_used TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS analyzed_items (
            id BIGSERIAL PRIMARY KEY,
            job_id TEXT NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
            author TEXT,
            raw_text TEXT NOT NULL,
            cleaned_text TEXT NOT NULL,
            sentiment TEXT NOT NULL,
            confidence DOUBLE PRECISION NOT NULL,
            vader_compound DOUBLE PRECISION NOT NULL,
            ml_probability DOUBLE PRECISION NOT NULL,
            emotion_tag TEXT NOT NULL,
            item_date TEXT NOT NULL,
            rating DOUBLE PRECISION,
            keywords_json TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS password_resets (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash TEXT NOT NULL UNIQUE,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """,
        "CREATE INDEX IF NOT EXISTS idx_sessions_jti ON sessions(token_jti)",
        "CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id)",
        "CREATE INDEX IF NOT EXISTS idx_analyzed_items_job_id ON analyzed_items(job_id)",
        "CREATE INDEX IF NOT EXISTS idx_analysis_jobs_created_at ON analysis_jobs(created_at DESC)",
        "CREATE INDEX IF NOT EXISTS idx_analysis_jobs_user_id ON analysis_jobs(user_id)",
        "CREATE INDEX IF NOT EXISTS idx_password_resets_token_hash ON password_resets(token_hash)",
        "CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id)",
    ]
    with conn.cursor() as cur:
        for stmt in statements:
            cur.execute(stmt)


@contextmanager
def get_connection() -> Generator[Any, None, None]:
    """Yield a Postgres (psycopg3) or SQLite3 connection with lazy schema init."""
    global _INITIALIZED_DB_KEY

    if _is_pg():
        import psycopg
        from psycopg.rows import dict_row

        url = settings.postgres_url
        pg_key = f"pg:{url[:48]}"
        conn = getattr(_PG_LOCAL, "conn", None)
        last_used = getattr(_PG_LOCAL, "last_used", 0.0)
        cached_key = getattr(_PG_LOCAL, "pg_key", None)

        if (
            conn is None
            or conn.closed
            or conn.broken
            or cached_key != pg_key
            or (_time.monotonic() - last_used) > _PG_MAX_IDLE_SECONDS
        ):
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass
            # prepare_threshold=None ensures full PgBouncer transaction-pooling compatibility (Neon).
            conn = psycopg.connect(
                url,
                row_factory=dict_row,
                prepare_threshold=None,
                connect_timeout=15,
                autocommit=False,
            )
            _PG_LOCAL.conn = conn
            _PG_LOCAL.pg_key = pg_key

        try:
            if _INITIALIZED_DB_KEY != pg_key:
                with _INIT_LOCK:
                    if _INITIALIZED_DB_KEY != pg_key:
                        _ensure_postgres_schema(conn)
                        conn.commit()
                        _INITIALIZED_DB_KEY = pg_key
            yield conn
            conn.commit()
            _PG_LOCAL.last_used = _time.monotonic()
        except (psycopg.OperationalError, psycopg.InterfaceError):
            try:
                conn.close()
            except Exception:
                pass
            _PG_LOCAL.conn = None
            _PG_LOCAL.last_used = 0.0
            raise
        except Exception:
            try:
                conn.rollback()
            except Exception:
                try:
                    conn.close()
                except Exception:
                    pass
                _PG_LOCAL.conn = None
                _PG_LOCAL.last_used = 0.0
            else:
                _PG_LOCAL.last_used = _time.monotonic()
            raise
        return

    db_path = settings.database_file
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    conn.execute("PRAGMA cache_size = -16000;")
    db_key = f"sqlite:{db_path}"
    if _INITIALIZED_DB_KEY != db_key or not db_path.exists():
        with _INIT_LOCK:
            if _INITIALIZED_DB_KEY != db_key or not db_path.exists():
                _ensure_sqlite_schema(conn)
                _INITIALIZED_DB_KEY = db_key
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
    global _INITIALIZED_DB_KEY
    with get_connection() as conn:
        if _is_pg():
            _ensure_postgres_schema(conn)
            _INITIALIZED_DB_KEY = f"pg:{settings.postgres_url[:48]}"
        else:
            _ensure_sqlite_schema(conn)
            _INITIALIZED_DB_KEY = f"sqlite:{settings.database_file}"


def ping_db() -> bool:
    """Run a lightweight connectivity check against the active database."""
    try:
        with get_connection() as conn:
            row = _execute(conn, "SELECT 1 AS ok").fetchone()
            return bool(row and row["ok"] == 1)
    except Exception:
        return False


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
        _execute(
            conn,
            """
            INSERT INTO users (id, full_name, email, password_hash, role, is_active, created_at)
            VALUES (?, ?, ?, ?, ?, 1, ?)
            """,
            (user_id, full_name.strip(), norm_email, password_hash, role, created_at),
        )
        row = _execute(conn, "SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row)


def get_user_by_email(email: str) -> dict[str, Any] | None:
    norm_email = email.strip().lower()
    with get_connection() as conn:
        if _is_pg():
            row = _execute(
                conn,
                "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
                (norm_email,),
            ).fetchone()
        else:
            row = _execute(
                conn,
                "SELECT * FROM users WHERE email = ? COLLATE NOCASE",
                (norm_email,),
            ).fetchone()
        return dict(row) if row else None


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = _execute(conn, "SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return dict(row) if row else None


def update_user_last_login(user_id: str) -> str:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        _execute(
            conn,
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
        _execute(
            conn,
            """
            INSERT INTO sessions (id, user_id, token_jti, expires_at, revoked, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (session_id, user_id, token_jti, expires_at, created_at),
        )


def get_active_session_by_jti(token_jti: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = _execute(
            conn,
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
        cursor = _execute(
            conn,
            "UPDATE sessions SET revoked = 1 WHERE token_jti = ?",
            (token_jti,),
        )
        return cursor.rowcount > 0


# ---------------------------------------------------------------------------
# Password Reset Tokens (SHA-256 hashed, single-use, TTL enforced)
# ---------------------------------------------------------------------------

def has_recent_password_reset(user_id: str, within_seconds: int = 60) -> bool:
    """Throttle duplicate reset emails for the same account within a short cooldown."""
    with get_connection() as conn:
        row = _execute(
            conn,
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
        _execute(
            conn,
            "UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0",
            (user_id,),
        )
        _execute(
            conn,
            """
            INSERT INTO password_resets (id, user_id, token_hash, expires_at, used, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (reset_id, user_id, token_hash, expires_at, created_at),
        )


def get_valid_password_reset_by_hash(token_hash: str) -> dict[str, Any] | None:
    """Return an unused, unexpired password_resets row matching token_hash."""
    with get_connection() as conn:
        row = _execute(
            conn,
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
        updated = _execute(
            conn,
            "UPDATE password_resets SET used = 1 WHERE id = ? AND user_id = ? AND used = 0",
            (reset_id, user_id),
        )
        if updated.rowcount == 0:
            return False
        _execute(
            conn,
            "UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0",
            (user_id,),
        )
        _execute(
            conn,
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (new_password_hash, user_id),
        )
        _execute(
            conn,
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
        _execute(
            conn,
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

        _executemany(
            conn,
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
            cursor = _execute(
                conn,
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
            cursor = _execute(
                conn,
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
        row = _execute(
            conn,
            "SELECT COUNT(*) AS cnt FROM analysis_jobs WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        return int(row["cnt"]) if row else 0


def get_job_by_id(job_id: str, user_id: str | None = None) -> dict[str, Any] | None:
    """Return a single job dict including its analyzed_items list, checking ownership."""
    with get_connection() as conn:
        if user_id:
            job_row = _execute(
                conn,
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
            job_row = _execute(
                conn,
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

        item_rows = _execute(
            conn,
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
            cursor = _execute(
                conn,
                "DELETE FROM analysis_jobs WHERE id = ? AND user_id = ?",
                (job_id, user_id),
            )
        else:
            cursor = _execute(conn, "DELETE FROM analysis_jobs WHERE id = ?", (job_id,))
        return cursor.rowcount > 0
