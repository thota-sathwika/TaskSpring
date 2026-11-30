from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
import os
from queue import Empty, Full, LifoQueue
import ssl
from threading import Lock
from urllib.parse import parse_qs, unquote, urlparse

import pg8000.dbapi

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is required. Add your Supabase PostgreSQL connection URL "
        "to the environment before starting TaskSpring."
    )


def _connection_args_for(database_url: str) -> dict:
    parsed_url = urlparse(database_url)
    if parsed_url.scheme not in {"postgres", "postgresql"}:
        raise ValueError("DATABASE_URL must use the postgres:// or postgresql:// scheme")
    if not parsed_url.hostname or not parsed_url.path.lstrip("/"):
        raise ValueError("DATABASE_URL must include a PostgreSQL host and database name")
    ssl_mode = parse_qs(parsed_url.query).get("sslmode", [""])[0].lower()
    args = {
        "host": parsed_url.hostname or "localhost",
        "port": parsed_url.port or 5432,
        "database": unquote(parsed_url.path.lstrip("/")),
        "user": unquote(parsed_url.username or ""),
        "password": unquote(parsed_url.password or ""),
        "timeout": 10,
    }
    if ssl_mode in {"require", "verify-ca", "verify-full"}:
        args["ssl_context"] = True if ssl_mode == "require" else ssl.create_default_context()
        if ssl_mode == "verify-ca":
            args["ssl_context"].check_hostname = False
    elif ssl_mode == "disable":
        args["ssl_context"] = False
    return args


_connection_args = _connection_args_for(DATABASE_URL)
pg8000.dbapi.paramstyle = "format"
MIGRATIONS_DIR = Path(__file__).resolve().parent.parent / "sql"


class DictCursor:
    def __init__(self, cursor):
        self._cursor = cursor

    @property
    def rowcount(self):
        return self._cursor.rowcount

    def _as_dict(self, row):
        if row is None:
            return None
        names = [column[0] for column in self._cursor.description]
        return dict(zip(names, row))

    def fetchone(self):
        return self._as_dict(self._cursor.fetchone())

    def fetchall(self):
        return [self._as_dict(row) for row in self._cursor.fetchall()]


class DatabaseConnection:
    def __init__(self, connection):
        self._connection = connection

    def execute(self, statement, params=None):
        cursor = self._connection.cursor()
        if params is None:
            cursor.execute(statement)
        else:
            cursor.execute(statement, params)
        return DictCursor(cursor)


@contextmanager
def _migration_connection(database_url: str):
    """Use a short-lived direct connection for schema migrations when provided."""
    connection = pg8000.dbapi.connect(**_connection_args_for(database_url))
    try:
        yield DatabaseConnection(connection)
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


class DatabasePool:
    def __init__(self, max_size: int = 8):
        self._max_size = max(1, max_size)
        self._idle = LifoQueue(maxsize=self._max_size)
        self._created = 0
        self._lock = Lock()

    def _open_connection(self):
        try:
            return self._idle.get_nowait()
        except Empty:
            with self._lock:
                if self._created < self._max_size:
                    self._created += 1
                    create_new = True
                else:
                    create_new = False
            if create_new:
                try:
                    return pg8000.dbapi.connect(**_connection_args)
                except Exception:
                    with self._lock:
                        self._created -= 1
                    raise
            try:
                return self._idle.get(timeout=10)
            except Empty as error:
                raise TimeoutError("No PostgreSQL connection became available") from error

    @contextmanager
    def connection(self):
        connection = self._open_connection()
        reusable = True
        try:
            yield DatabaseConnection(connection)
            connection.commit()
        except Exception:
            try:
                connection.rollback()
            except Exception:
                reusable = False
            raise
        finally:
            if reusable:
                try:
                    self._idle.put_nowait(connection)
                except Full:
                    reusable = False
            if not reusable:
                try:
                    connection.close()
                finally:
                    with self._lock:
                        self._created -= 1


pool = DatabasePool(max_size=int(os.getenv("DB_POOL_SIZE", "8")))


@asynccontextmanager
async def lifespan_pool():
    migration_url = os.getenv("DATABASE_URL_UNPOOLED", DATABASE_URL).strip() or DATABASE_URL
    with _migration_connection(migration_url) as conn:
        # Serialize concurrent cold starts so two serverless instances do not
        # attempt to apply the same migration at the same time.
        conn.execute("SELECT pg_advisory_xact_lock(731942018)")
        conn.execute(
            "CREATE TABLE IF NOT EXISTS schema_migrations "
            "(name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())"
        )
        for migration in sorted(MIGRATIONS_DIR.glob("*.sql")):
            applied = conn.execute(
                "SELECT 1 FROM schema_migrations WHERE name = %s", (migration.name,)
            ).fetchone()
            if applied:
                continue
            for statement in migration.read_text(encoding="utf-8").split(";"):
                if statement.strip():
                    conn.execute(statement)
            conn.execute(
                "INSERT INTO schema_migrations (name) VALUES (%s) ON CONFLICT (name) DO NOTHING",
                (migration.name,),
            )
    yield
