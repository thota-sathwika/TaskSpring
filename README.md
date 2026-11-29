# TaskSpring — Project & Task Tracker

TaskSpring is a PostgreSQL-powered project tracker for planning projects, organizing tasks, and seeing what skills each project helps you practice. Create an account, set deadlines, and keep your progress in one private dashboard.

> **Live demo:** Add your Vercel URL here after deployment.

## Features

- Sign up and sign in with account-scoped projects and tasks.
- Create projects, milestones, and tasks with status, priority, due date, required skills, and acceptance criteria.
- Track task completion and see total, completed, and remaining projects.
- Explore a project skill map and learning opportunities based on task skill tags.
- Switch between light and dark mode.
- Receive email reminders before task deadlines when SMTP is configured.
- Ask the optional AI Coach for project planning suggestions when an OpenAI API key is configured.
- Use PostgreSQL for all application data, with SQL migrations, constraints, indexes, and a migration history table.

## How it works

```text
Browser dashboard ── FastAPI ── pg8000 ── PostgreSQL
                     ├── SQL migrations
                     ├── SMTP email reminders (optional)
                     └── OpenAI AI Coach (optional)
```

The backend uses explicit SQL through `pg8000`, a pure-Python PostgreSQL driver. There is no ORM or second application database. PostgreSQL stores users, hashed sessions, projects, milestones, tasks, and reminder records.

## Technology

- **Backend:** Python, FastAPI, Uvicorn
- **Database:** PostgreSQL
- **Database driver:** pg8000
- **Frontend:** HTML, CSS, and JavaScript
- **Deployment:** Docker Compose for local development; Vercel Functions plus managed PostgreSQL for a hosted demo

## Run locally

You need Python 3.11 or newer and a running PostgreSQL database. Docker Desktop is optional; install PostgreSQL directly if Docker is unavailable.

### 1. Get the code

```powershell
git clone https://github.com/thota-sathwika/TaskSpring.git
cd TaskSpring
```

If you already have this folder, open a terminal in the project folder and continue with step 2.

### 2. Configure PostgreSQL

Create a PostgreSQL database and login role, then set `DATABASE_URL` in your terminal. TaskSpring loads ignored `.env.local` and `.env` files for local runs, so it can use Neon CLI's pulled connection values directly. For the Compose defaults, use:

```text
postgresql://tracker:tracker_dev_password@localhost:5432/project_tracker
```

For Docker Compose, start the included PostgreSQL and API containers instead:

```powershell
docker compose up --build
```

### 3. Install dependencies and start the API

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$env:DATABASE_URL = "postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/YOUR_DATABASE"
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

On first startup the application creates the schema by applying the SQL migrations in `sql/`. Open **http://127.0.0.1:8000/** to create an account, or **http://127.0.0.1:8000/docs** to explore the API. The dashboard is at **http://127.0.0.1:8000/app/** after signing in.

### Optional integrations

Copy `.env.example` to `.env` and set SMTP values to enable deadline email reminders. Set `OPENAI_API_KEY` to enable the AI Coach. Keep real credentials in `.env` locally or in your hosting provider's secret settings; never commit them.

## Add this project to GitHub

Create an empty repository on GitHub. Do not add a README or license there if you already have those files locally. Then run these commands from the project folder, replacing the URL with your own repository URL:

```powershell
git remote add origin https://github.com/thota-sathwika/TaskSpring.git
git add .
git commit -m "Prepare TaskSpring for deployment"
git push -u origin main
```

If `git remote add origin` says `origin` already exists, update it with `git remote set-url origin https://github.com/thota-sathwika/TaskSpring.git`, then push. Git ignores `.env`, `.env.local`, `.venv`, and Python cache files through `.gitignore`.

## Deploy on Vercel

TaskSpring's FastAPI app can run as a Vercel Python Function. PostgreSQL remains a separate managed database; Vercel does not run the PostgreSQL server for this project. Use a PostgreSQL provider such as Neon and its pooled connection string.

1. Push the project to GitHub using the commands above.
2. In Vercel, select **Add New → Project**, import your repository, and leave the **Root Directory** set to the repository root.
3. Create a PostgreSQL database with a provider such as Neon. Copy the provider's pooled connection string.
4. In Vercel project **Settings → Environment Variables**, add:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Your PostgreSQL pooled connection URL, including `sslmode=require` if required by your provider |
   | `DATABASE_URL_UNPOOLED` | The direct (non-pooled) PostgreSQL connection URL, used only to apply schema migrations |
   | `COOKIE_SECURE` | `true` |
   | `DB_POOL_SIZE` | `1` |
   | `CRON_SECRET` | A long, random secret used to protect the reminder endpoint |

5. Add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM` if you want email reminders. Add `OPENAI_API_KEY` if you want the AI Coach. These integrations are optional.
6. Deploy. After deployment, open `https://YOUR-PROJECT.vercel.app/health`; it should return `{"status":"ok","database":"postgresql"}`. Then open the site root and create your account.
7. Replace the demo URL at the top of this README with your live Vercel URL.

Vercel runs the protected reminder endpoint once daily using the schedule in `vercel.json`. The application applies any pending SQL migrations at startup. For the exact environment variables and hosting notes, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Project structure

```text
app/
  main.py       FastAPI routes, authentication, email, and AI Coach
  db.py         PostgreSQL connection pool and SQL migration runner
sql/            PostgreSQL schema migrations
web/            Sign-in page, dashboard, styles, and browser JavaScript
compose.yaml    Local PostgreSQL and API services
Dockerfile      Container image for the API
vercel.json     Vercel cron schedule and function file inclusion
DEPLOYMENT.md   Hosting and environment variable notes
VIDEO_DEMO.md   Suggested walkthrough for a project demonstration
```

## PostgreSQL concepts demonstrated

- Relational tables, primary keys, foreign keys, and cascade behavior
- `CHECK` constraints for valid task status and priority values
- Indexes for common project, status, and deadline queries
- PostgreSQL `TEXT[]`, `ILIKE`, aggregate filters, and `LATERAL unnest`
- Parameterized SQL, account-scoped queries, transactions, and a bounded connection pool
- Versioned SQL migrations tracked in `schema_migrations`

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/signup` | Create an account and sign in |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/logout` | Sign out |
| `GET`, `POST` | `/projects` | List or create projects |
| `GET`, `PATCH`, `DELETE` | `/projects/{id}` | Read, update, or delete a project |
| `GET`, `POST` | `/projects/{id}/tasks` | List, filter, or create tasks |
| `GET`, `PATCH`, `DELETE` | `/tasks/{id}` | Read, update, or delete a task |
| `GET` | `/projects/{id}/summary` | Task counts and completion percentage |
| `GET` | `/projects/{id}/skills` | Skills and completed tasks per skill |
| `GET` | `/portfolio/summary` | Completed and remaining project counts |
| `GET` | `/health` | Check API and PostgreSQL connectivity |

Interactive API docs are available at `/docs`; the OpenAPI schema is at `/api/schema.json`.

## License

Add a license before redistributing this project. Until then, all rights are reserved by the project author.
