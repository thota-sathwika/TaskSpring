from contextlib import asynccontextmanager, contextmanager
from pathlib import Path
import os
from queue import Empty, Full, LifoQueue
import ssl
from threading import Lock
from urllib.parse import parse_qs, unquote, urlparse

import pg8000.dbapi

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://tracker:tracker_dev_password@localhost:5432/project_tracker",
)
_url = urlparse(DATABASE_URL)
_ssl_mode = parse_qs(_url.query).get("sslmode", [""])[0].lower()
_connection_args = {
    "host": _url.hostname or "localhost",
    "port": _url.port or 5432,
    "database": unquote(_url.path.lstrip("/")),
    "user": unquote(_url.username or ""),
    "password": unquote(_url.password or ""),
    "timeout": 10,
}
if _ssl_mode in {"require", "verify-ca", "verify-full"}:
    _connection_args["ssl_context"] = True if _ssl_mode == "require" else ssl.create_default_context()
    if _ssl_mode == "verify-ca":
        _connection_args["ssl_context"].check_hostname = False
elif _ssl_mode == "disable":
    _connection_args["ssl_context"] = False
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
    with pool.connection() as conn:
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
            conn.execute("INSERT INTO schema_migrations (name) VALUES (%s)", (migration.name,))
    yield
