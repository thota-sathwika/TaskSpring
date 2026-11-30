# TaskSpring

**A project and task tracker**

TaskSpring helps people plan projects, organize milestones and tasks, track deadlines, and see which skills they are practicing. It uses FastAPI for the backend and Supabase-hosted PostgreSQL for persistent data storage.

**Live app:** [Open TaskSpring](https://task-spring-beryl.vercel.app/) · [API health check](https://task-spring-beryl.vercel.app/health)

Create an account on the live site, then create a project to get started.

## Problem and solution

Project work can be hard to follow when tasks, milestones, deadlines, and learning goals are spread across different places. TaskSpring brings them into one private workspace. Each task can include a priority, optional due date, acceptance criteria, and required skills. The dashboard summarizes progress and suggests learning opportunities based on task skills.

## Features

- Sign up, sign in, and sign out
- Private projects, milestones, and tasks
- Task status, priority, optional due date, required skills, and acceptance criteria
- Project and overall progress summaries
- Skill map and learning opportunities based on task skills
- Light and dark themes
- Optional deadline reminder emails
- Optional AI Coach for planning suggestions

Email reminders require SMTP configuration. The AI Coach requires an OpenAI API key.

## Architecture

The browser serves the HTML, CSS, and JavaScript interface. It sends same-origin HTTP requests to FastAPI. FastAPI validates requests, checks the signed-in account, and runs parameterized SQL through pg8000. Supabase hosts the PostgreSQL database. Versioned SQL migrations create and update the database schema when the application starts.

```text
Browser (HTML, CSS, JavaScript)
              │ HTTPS + secure session cookie
              ▼
       FastAPI application
        (Vercel deployment)
              │ pg8000 + parameterized SQL
              ▼
      Supabase PostgreSQL
       (managed cloud database)

Optional integrations: SMTP email · OpenAI Responses API
```

## Database design

PostgreSQL is the application database. Users, sessions, projects, milestones, tasks, and reminder records are stored in Supabase PostgreSQL. The project uses SQL directly through pg8000 and does not use an ORM.

### Database relationships

```text
users 1 ─────< auth_sessions
  │
  └──────────< projects 1 ─────< milestones
                         │
                         └─────< tasks 1 ─────< email_reminders
```

- One user can own many projects. Deleting a user deletes their sessions and projects.
- A project can contain many milestones and tasks. Deleting a project deletes its milestones and tasks.
- A task may belong to a milestone. A composite foreign key ensures the milestone belongs to the same project; deleting the milestone clears the task's milestone reference.
- Each reminder belongs to a task and due date. The task and due date together form its primary key, preventing duplicate reminders for one deadline.
- Primary keys, foreign keys, unique indexes, check constraints, and indexes help preserve data integrity and speed up common queries.

### How database storage works

1. Versioned SQL files in the `sql/` folder define the schema. At startup, TaskSpring checks `schema_migrations` and applies each migration once.
2. `DATABASE_URL` connects normal application requests to Supabase using its transaction pooler.
3. `DATABASE_URL_UNPOOLED` is used for schema migrations. Configure it with Supabase's session pooler or a direct connection that is reachable from your hosting environment.
4. FastAPI sends parameterized SQL through pg8000. PostgreSQL checks constraints and relationships, runs each query, and returns the result.
5. Passwords are stored as PBKDF2 hashes. The browser receives an HTTP-only session cookie, while PostgreSQL stores the session token hash.

## Workflow

1. Create an account or sign in.
2. Create a project and optionally add milestones.
3. Add tasks with a status, priority, due date, skills, and acceptance criteria.
4. Update tasks as the work moves forward.
5. Review project summaries, overall progress, and the skill map.
6. If configured, receive deadline reminder emails or ask the AI Coach for planning ideas.

## Technology stack

| Technology | Purpose |
| --- | --- |
| Python | Backend programming language |
| FastAPI | Web application and REST API |
| Supabase | Managed PostgreSQL database platform |
| PostgreSQL | Relational application database |
| pg8000 | Pure-Python PostgreSQL driver |
| HTML, CSS, JavaScript | Browser interface |
| SQL migrations | Versioned database schema changes |
| Vercel | Hosted FastAPI deployment |
| SMTP | Optional deadline reminder emails |
| OpenAI Responses API | Optional AI Coach |



## 📁 Project Structure

```text
TaskSpring/
│
├── app/
│   ├── main.py                  # FastAPI application and API routes
│   └── db.py                    # Database connection and migrations
│
├── sql/
│   ├── 001_initial.sql          # Initial database schema
│   ├── 002_accounts_and_task_details.sql
│   │                              # Accounts and task details
│   └── 003_email_reminders.sql  # Email reminder database changes
│
├── web/
│   ├── index.html               # Main application page
│   └── app.js                   # Frontend application logic
│
├── .env.example                 # Environment variable template
├── .gitignore                   # Files excluded from Git
├── .python-version              # Python runtime version
├── DEPLOYMENT.md                # Deployment instructions
├── README.md                    # Project documentation
├── requirements.txt             # Python dependencies
├── vercel.json                  # Vercel deployment configuration
└── VIDEO_DEMO.md                # Demo video information
```


## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/signup` | Create an account and start a session |
| POST | `/auth/login` | Sign in |
| POST | `/auth/logout` | End the current session |
| GET | `/auth/me` | Get the signed-in account |
| GET | `/health` | Check API and PostgreSQL connectivity |
| GET, POST | `/projects` | List or create projects |
| GET, PATCH, DELETE | `/projects/{project_id}` | Read, edit, or delete a project |
| GET, POST | `/projects/{project_id}/milestones` | List or create milestones |
| GET, POST | `/projects/{project_id}/tasks` | List or create tasks |
| GET, PATCH, DELETE | `/tasks/{task_id}` | Read, edit, or delete a task |
| GET | `/projects/{project_id}/summary` | Get project progress totals |
| GET | `/projects/{project_id}/skills` | Get skills and skill progress |
| GET | `/portfolio/summary` | Get overall completed and remaining projects |
| GET | `/ai/status` | Check AI Coach configuration |
| POST | `/ai/chat` | Ask the optional AI Coach |
| GET | `/internal/cron/email-reminders` | Protected scheduled email reminder endpoint |

Interactive API documentation is available at `/docs`. The OpenAPI schema is at `/api/schema.json`.

## Getting started

### Requirements

- Git
- Python 3.11 or newer for local development
- Python 3.12, 3.13, or 3.14 for Vercel deployment
- A Supabase account and project

### 1. Create a Supabase project

1. Open the [Supabase Dashboard](https://supabase.com/dashboard) and create a new project.
2. Give it a project name such as `taskspring`, choose a region, and set a strong database password.
3. Wait until the database has finished provisioning.
4. Open **Connect** in the project dashboard. Find the PostgreSQL connection strings for the poolers.

### 2. Configure database connection URLs

TaskSpring uses two connection URLs so that normal requests and schema migrations can use the appropriate Supabase connection mode:

- `DATABASE_URL`: use the **Transaction pooler** URL (usually port `6543`) for application requests.
- `DATABASE_URL_UNPOOLED`: use the **Session pooler** URL (usually port `5432`) for schema migrations. A direct database URL can be used if it is reachable from your hosting network.

Copy the complete URI supplied by Supabase, including its username, password, host, database name, and `sslmode=require` query parameter. Do not construct the URL by guessing the project host or username. If your database password contains special characters, use the exact encoded connection URI supplied by Supabase.

### 3. Clone and configure the application

```powershell
git clone https://github.com/thota-sathwika/TaskSpring.git
cd TaskSpring
Copy-Item .env.example .env
```

Open `.env` and paste the two Supabase URLs into `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. Keep the file private; it is ignored by Git.

### 4. Install and run locally

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
py -m uvicorn app.main:app --reload
```

On first startup, TaskSpring connects to Supabase and applies the SQL files in `sql/`. Open [http://127.0.0.1:8000](http://127.0.0.1:8000), create an account, and add a project, milestone, and task. The API health check is at `/health` and the API reference is at `/docs`.

### 5. Verify records in Supabase

1. Open your Supabase project.
2. Select **Table Editor** from the left navigation.
3. Find tables such as `users`, `projects`, `milestones`, and `tasks`.
4. Create or update records in TaskSpring, then refresh the corresponding table in Supabase.
5. Confirm that the new rows appear in the hosted database.

The `schema_migrations` table records which SQL migration files have been applied. The first application startup creates the schema automatically. A PostgreSQL advisory transaction lock serializes migration runs if more than one serverless instance starts at the same time.

You can inspect the migration history in Supabase **SQL Editor** with:

```sql
SELECT name, applied_at
FROM public.schema_migrations
ORDER BY applied_at;
```

## Deploy on Vercel

1. Push the updated project to the GitHub repository.
2. In [Vercel](https://vercel.com/), choose **Add New → Project** and import the repository. Keep the project root as the Root Directory and allow Vercel to detect the FastAPI application in `app/main.py`.
3. Open the Vercel project **Settings → Environment Variables**.
4. Add `DATABASE_URL` with the Supabase Transaction pooler connection URI.
5. Add `DATABASE_URL_UNPOOLED` with the Supabase Session pooler connection URI (or a reachable direct connection URI).
6. Add `COOKIE_SECURE=true` and `DB_POOL_SIZE=1`.
7. Add `CRON_SECRET` if you use the scheduled email-reminder endpoint. Add the SMTP variables to enable email reminders and `OPENAI_API_KEY` to enable the AI Coach.
8. Redeploy the project so the new environment variables take effect.
9. Open `https://YOUR-VERCEL-DOMAIN/health`. A successful response includes `"status":"ok"` and `"database":"postgresql"`.
10. Register a test account and create a sample project. Confirm that its rows appear in Supabase Table Editor.

Vercel functions do not run continuously, so the in-process email loop is disabled there. `vercel.json` schedules the protected `/internal/cron/email-reminders` endpoint daily at 03:30 UTC. Configure `CRON_SECRET` in Vercel to protect this endpoint.

## Environment variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Supabase Transaction pooler URL for application queries |
| `DATABASE_URL_UNPOOLED` | Recommended | Supabase Session pooler or direct URL for startup SQL migrations |
| `DB_POOL_SIZE` | Optional | Maximum application connections; use `1` for a small Vercel deployment |
| `COOKIE_SECURE` | `true` in production | Sends the sign-in cookie only over HTTPS |
| `PORT` | Optional | HTTP port; defaults to `8000` |
| `CRON_SECRET` | For scheduled reminders | Protects the Vercel reminder endpoint |
| `SMTP_HOST`, `SMTP_PORT` | Optional | SMTP server and port for reminder emails |
| `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | Optional | SMTP login and sender address |
| `SMTP_USE_TLS`, `SMTP_USE_SSL` | Optional | Select SMTP STARTTLS or implicit TLS |
| `EMAIL_REMINDER_DAYS` | Optional | Reminder lead time; defaults to one day |
| `EMAIL_REMINDER_POLL_SECONDS` | Optional | Local reminder polling interval |
| `OPENAI_API_KEY` | Optional | Enables the AI Coach |
| `OPENAI_MODEL` | Optional | AI model used by the coach |

Never commit `.env`, `.env.local`, or real database credentials. Configure production secrets in Vercel's environment-variable settings.

## Important migration note

The SQL migrations create the TaskSpring schema in the new Supabase project; they do not automatically copy existing rows from a previous Neon or local PostgreSQL database. If your old database contains records you want to preserve, export and import that data separately before switching the live application. Keep a backup of the old database until you have verified the new one.

## Learning outcomes

- How to model relational data using PostgreSQL keys, constraints, indexes, and array columns.
- How to version database schema changes with SQL migrations.
- How FastAPI routes, HTTP-only cookies, and PostgreSQL-backed sessions work together.
- How to connect a Python application to Supabase PostgreSQL and deploy it with Vercel.
