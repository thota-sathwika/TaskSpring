# TaskSpring Project Tracker

A small intermediate-level project and task tracker with a browser dashboard, account sign-in, and REST API. It demonstrates relational modeling, database constraints, indexes, sessions, filtering, and aggregate queries using PostgreSQL as the **only** database.

## How it fits together

```text
Browser dashboard → FastAPI → pg8000 → PostgreSQL
```

The API uses explicit SQL rather than an ORM, so you can see how requests map to PostgreSQL operations. Accounts have private sessions and projects; projects own milestones and tasks; tasks include skills needed and acceptance criteria. Foreign keys, checks, and database sessions keep relationships and account access scoped. A skill map aggregates task skills and completion for a project. The overview counts completed and remaining projects. Learning opportunities suggest role pathways and next skills from task tags. Configured SMTP sends the project owner a reminder one day before an open task's deadline; PostgreSQL records sent reminders to avoid repeats. A bounded database connection pool reuses PostgreSQL connections. The API uses pg8000, a pure-Python PostgreSQL driver, so it does not need a native libpq DLL.

## Run it

Requirements: Python 3.11+ and PostgreSQL. Docker Compose can run both services if Docker is available.

### Use an installed PostgreSQL service

1. Make sure PostgreSQL is running. From this folder, install the API dependencies:

   ```sh
   py -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   ```

2. The defaults in `.env.example` expect the `tracker` role and `project_tracker` database. Start the API:

   ```sh
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
   ```

### Use Docker Compose

From this folder run:

```sh
docker compose up --build
```

Compose starts PostgreSQL and the API. On startup, the API applies any new migration in `sql/` once. Open http://127.0.0.1:8000/.

Create an account to open the protected dashboard at http://127.0.0.1:8000/app/. You can rename projects, add and edit tasks (including their due dates), update status, filter tasks, and view project progress, project totals, a skill map, suggested learning pathways, and the optional AI Coach. API docs are at http://127.0.0.1:8000/docs. See `VIDEO_DEMO.md` for a recording outline and `DEPLOYMENT.md` for hosting.

Email reminder delivery needs SMTP settings. Copy `.env.example` to `.env` for Compose and fill `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM`. For the local Python server, set these environment variables in the shell before starting Uvicorn. Without SMTP settings, the app runs normally and skips outbound email.

The AI Coach needs an OpenAI API key: set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in `.env` for Compose, or in the hosting provider's secret settings. It sends the selected project's task details and the user's question to OpenAI; the key stays on the server and chat history is not stored in TaskSpring. Keep `.env` out of version control. API usage may be billed separately from ChatGPT.

## Sign-in and task details

Create an account from the homepage with a name, email, and password of at least 10 characters. Sign-in creates an HTTP-only session cookie; the session token is stored as a hash in PostgreSQL. Each project is scoped to its account. Existing projects without an owner are assigned to the first account created after this update.

When adding a task, include a comma-separated list of required skills (for example, `UX design, Figma, writing`) and acceptance criteria describing what “done” means. Tasks also support priority, due date, status, and filtering.

## Example workflow

Create a project:

```sh
curl -X POST http://127.0.0.1:8000/projects -H "Content-Type: application/json" -d '{"name":"Website refresh","description":"Ship the new site"}'
```

Create a task (replace `1` with the returned project ID):

```sh
curl -X POST http://127.0.0.1:8000/projects/1/tasks -H "Content-Type: application/json" -d '{"title":"Draft the landing page","priority":3,"status":"todo"}'
```

List tasks, optionally filtered by `status`, `priority`, or a text `q` search:

```sh
curl "http://127.0.0.1:8000/projects/1/tasks?status=todo&limit=20&offset=0"
```

Move a task through the workflow:

```sh
curl -X PATCH http://127.0.0.1:8000/tasks/1 -H "Content-Type: application/json" -d '{"status":"in_progress"}'
```

See project-level task totals:

```sh
curl http://127.0.0.1:8000/projects/1/summary
```

## API overview

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/signup` | Create an account and sign in |
| POST | `/auth/login` | Sign in |
| POST | `/auth/logout` | End the current session |
| GET/POST | `/projects` | List or create projects |
| GET/PATCH/DELETE | `/projects/{id}` | Read, update, or delete a project |
| POST | `/projects/{id}/milestones` | Add a milestone |
| GET | `/projects/{id}/milestones` | List milestones |
| POST/GET | `/projects/{id}/tasks` | Create or filter tasks |
| GET/PATCH/DELETE | `/tasks/{id}` | Read, update, or delete a task |
| GET | `/projects/{id}/summary` | Task counts and completion percentage |
| GET | `/projects/{id}/skills` | Skills required by tasks and completion per skill |
| GET | `/health` | API and database readiness |

Task statuses are `todo`, `in_progress`, `blocked`, and `done`. Priorities range from 1 (low) to 5 (high). Dates use ISO format (`YYYY-MM-DD`). Project and task API examples require an authenticated session; the dashboard handles sign-in automatically.

## Database notes

The migrations are in `sql/`. PostgreSQL stores timestamps in `TIMESTAMPTZ`, validates status and priority, indexes common project/status/date lookups, stores required skills as `TEXT[]`, and performs case-insensitive task search with `ILIKE`. The migration runner records applied migration names in `schema_migrations`.

For a clean local reset, run `docker compose down -v` (this deletes the local database volume), then start the database and API again.
