# TaskSpring

**A PostgreSQL project and task tracker**

TaskSpring helps people plan projects, organize milestones and tasks, track deadlines, and see which skills they are practicing.

**Build it quickly:** install Docker Desktop, open a terminal in the project folder, and run:

~~~powershell
docker compose up --build
~~~

Then open [http://localhost:8000](http://localhost:8000).

**Live demo:** [Open TaskSpring on Vercel](https://task-spring-beryl.vercel.app/) · [Submitted deployment URL](https://task-spring-bxrtma8zu-thota-sathwika.vercel.app/) · [PostgreSQL health check](https://task-spring-beryl.vercel.app/health)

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

The browser serves the HTML, CSS, and JavaScript interface. It sends same-origin HTTP requests to FastAPI. FastAPI validates requests, checks the signed-in account, and runs parameterized SQL through pg8000. PostgreSQL stores the application data. SQL migrations create and update the database schema at startup.

~~~text
Browser (HTML, CSS, JavaScript)
              │ HTTP + secure session cookie
              ▼
       FastAPI application
              │ pg8000 + parameterized SQL
              ▼
         PostgreSQL (Neon)

Optional integrations: SMTP email · OpenAI Responses API
Local development: Docker Compose · Hosting: Vercel
~~~

## PostgreSQL database

PostgreSQL is the only application database. Users, sessions, projects, milestones, tasks, and reminder records are stored in PostgreSQL. The project uses SQL directly through pg8000 and does not use an ORM.

### Database relationships

~~~text
users 1 ─────< auth_sessions
  │
  └──────────< projects 1 ─────< milestones
                         │
                         └─────< tasks 1 ─────< email_reminders
~~~

- One user can own many projects. Deleting a user deletes their sessions and projects.
- A project can contain many milestones and tasks. Deleting a project deletes its milestones and tasks.
- A task may belong to a milestone. A composite foreign key ensures the milestone belongs to the same project; deleting the milestone clears the task’s milestone reference.
- Each reminder belongs to a task and due date. The task and due date together form its primary key, preventing duplicate reminders for one deadline.
- Primary keys, foreign keys, unique indexes, check constraints, and indexes help preserve data integrity and speed up common queries.

### How PostgreSQL works in TaskSpring

1. Versioned SQL files in the sql folder define the schema. At startup, TaskSpring checks schema_migrations and applies each migration once.
2. DATABASE_URL connects normal application requests to PostgreSQL. Use a pooled URL for hosted app requests.
3. DATABASE_URL_UNPOOLED is used for schema migrations when configured; it should be a direct, non-pooled connection.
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
| PostgreSQL | Relational application database |
| pg8000 | Pure-Python PostgreSQL driver |
| HTML, CSS, JavaScript | Browser interface |
| SQL migrations | Versioned database schema changes |
| Neon | Managed PostgreSQL hosting |
| Vercel | Hosted FastAPI deployment |
| Docker Compose | Builds the app and starts local PostgreSQL |
| SMTP | Optional deadline reminder emails |
| OpenAI Responses API | Optional AI Coach |
| pgAdmin 4 | Optional desktop database management and query tool |

## Project structure

~~~text
app/
  main.py       FastAPI routes, authentication, reminders, and AI Coach
  db.py         PostgreSQL connection pool and migration runner
sql/
  001_initial.sql
  002_accounts_and_task_details.sql
  003_email_reminders.sql
web/
  login.html    Sign-in and account creation page
  index.html    Project dashboard
  app.js        Dashboard behavior and API requests
  styles.css    Light and dark theme styles
compose.yaml    Local PostgreSQL and API services
Dockerfile      API container definition
vercel.json     Vercel settings and scheduled reminder endpoint
.env.example   Example local environment configuration
DEPLOYMENT.md   Hosting and environment variable notes
VIDEO_DEMO.md  Suggested project video walkthrough
~~~

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| POST | /auth/signup | Create an account and start a session |
| POST | /auth/login | Sign in |
| POST | /auth/logout | End the current session |
| GET | /auth/me | Get the signed-in account |
| GET | /health | Check API and PostgreSQL connectivity |
| GET, POST | /projects | List or create projects |
| GET, PATCH, DELETE | /projects/{project_id} | Read, edit, or delete a project |
| GET, POST | /projects/{project_id}/milestones | List or create milestones |
| GET, POST | /projects/{project_id}/tasks | List or create tasks |
| GET, PATCH, DELETE | /tasks/{task_id} | Read, edit, or delete a task |
| GET | /projects/{project_id}/summary | Get project progress totals |
| GET | /projects/{project_id}/skills | Get skills and skill progress |
| GET | /portfolio/summary | Get overall completed and remaining projects |
| GET | /ai/status | Check AI Coach configuration |
| POST | /ai/chat | Ask the optional AI Coach |
| GET | /internal/cron/email-reminders | Protected scheduled email reminder endpoint |

Interactive API documentation is at /docs. The OpenAPI schema is at /api/schema.json.

## Getting started

### Requirements

- Git
- Docker Desktop with its engine running

### Run locally with Docker

1. Clone the repository:

~~~powershell
git clone https://github.com/thota-sathwika/TaskSpring.git
cd TaskSpring
~~~

2. Build the application image and start the API and PostgreSQL database:

~~~powershell
docker compose up --build
~~~

3. Open [http://localhost:8000](http://localhost:8000), create an account, then create a project. The dashboard is at /app/ and the database health check is at /health.

Stop the services with Ctrl+C. PostgreSQL data is kept in the postgres_data Docker volume.

### Environment variables

Copy .env.example to .env and configure only the integrations you use. Docker Compose supplies local PostgreSQL defaults. Never commit real credentials or paste them into source code.

| Variable | Required? | Purpose |
| --- | --- | --- |
| DATABASE_URL | Yes outside Docker Compose | PostgreSQL connection URL; use a pooled connection URL for hosted app requests |
| DATABASE_URL_UNPOOLED | Recommended with pooled connections | Direct connection used to apply SQL migrations |
| DB_POOL_SIZE | Optional | Maximum app database connections; use 1 for a small Vercel deployment |
| COOKIE_SECURE | Set true in production | Sends the sign-in cookie only over HTTPS |
| PORT | Optional | HTTP port; defaults to 8000 in the container |
| CRON_SECRET | For scheduled reminders | Protects the Vercel reminder endpoint |
| SMTP_HOST, SMTP_PORT | Optional | SMTP server and port for reminder emails |
| SMTP_USERNAME, SMTP_PASSWORD, SMTP_FROM | Optional | SMTP login and sender address |
| SMTP_USE_TLS, SMTP_USE_SSL | Optional | Select SMTP STARTTLS or implicit TLS |
| EMAIL_REMINDER_DAYS | Optional | Reminder lead time; defaults to one day |
| EMAIL_REMINDER_POLL_SECONDS | Optional | Local reminder polling interval |
| OPENAI_API_KEY | Optional | Enables the AI Coach |
| OPENAI_MODEL | Optional | AI model used by the coach |

For hosted deployments, store credentials in the provider’s environment-variable settings. Do not commit .env or .env.local.

### Run without Docker

Install PostgreSQL and create a database and login role. Set DATABASE_URL to the local database connection, then install and run the app:

~~~powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
$env:DATABASE_URL = 'postgresql://USER:PASSWORD@localhost:5432/DATABASE'
py -m uvicorn app.main:app --reload
~~~

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

## Deployment

**Stable live Vercel app:** [https://task-spring-beryl.vercel.app/](https://task-spring-beryl.vercel.app/)<br>
**Submitted deployment URL:** [https://task-spring-bxrtma8zu-thota-sathwika.vercel.app/](https://task-spring-bxrtma8zu-thota-sathwika.vercel.app/)<br>
**PostgreSQL health check:** [https://task-spring-beryl.vercel.app/health](https://task-spring-beryl.vercel.app/health)

Vercel hosts the FastAPI app; Neon hosts the PostgreSQL database. The database is a separate managed service. Push changes to the connected main branch to trigger a Vercel deployment. Configure DATABASE_URL, DATABASE_URL_UNPOOLED, COOKIE_SECURE, DB_POOL_SIZE, and CRON_SECRET in the Vercel project settings. For full hosting notes and optional integrations, see [DEPLOYMENT.md](DEPLOYMENT.md).

## What I learned

- How to model relational data using PostgreSQL keys, constraints, indexes, and array columns.
- How to write parameterized SQL and scope database operations to the signed-in user.
- How SQL migrations evolve a database schema.
- How FastAPI routes, HTTP-only cookies, and PostgreSQL-backed sessions work together.
- How to deploy a Python application with a managed PostgreSQL database.

## Future improvements

- Add email verification, password reset, and login rate limiting.
- Add automated coverage for authentication, API permissions, and migrations.
- Add project sharing and collaborator roles inside TaskSpring.
- Add richer charts and exportable project reports.
- Add production database backups and monitoring.

## Author

**Thota Sathwika**<br>
B.Tech, Computer Science and Engineering<br>
GitHub: [@thota-sathwika](https://github.com/thota-sathwika)<br>
Project repository: [TaskSpring](https://github.com/thota-sathwika/TaskSpring)

## License

No license has been added. All rights are reserved by the author.
