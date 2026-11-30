# TaskSpring

TaskSpring helps users plan projects, organize milestones and tasks, track deadlines, and monitor the skills they are practicing.

It is built using FastAPI and Supabase PostgreSQL, with a responsive frontend developed using HTML, CSS, and JavaScript.

**Live Application:** [Open TaskSpring](https://task-spring-beryl.vercel.app/) · [API Health Check](https://task-spring-beryl.vercel.app/health)

Create an account on the live application and start organizing your work.

---

## Problem and Solution

Project work can be difficult to manage when tasks, milestones, deadlines, and learning goals are spread across different platforms.

TaskSpring brings these activities together in one workspace. Each task can include a priority, optional due date, acceptance criteria, and required skills. The dashboard summarizes progress and suggests learning opportunities based on task skills.

## Features

- User registration, sign in, and sign out
- Private projects, milestones, and tasks
- Task status, priority, and optional due dates
- Required skills and acceptance criteria
- Project and overall progress summaries
- Skill map and learning opportunities
- Light and dark themes
- Optional deadline reminder emails
- Optional AI Coach for planning suggestions

Email reminders require SMTP configuration. The AI Coach requires an OpenAI API key.

## Architecture

The browser serves the HTML, CSS, and JavaScript interface. It sends same-origin HTTP requests to FastAPI. FastAPI validates requests, checks the signed-in account, and executes parameterized SQL through pg8000. Supabase hosts the PostgreSQL database.

Versioned SQL migrations create and update the database schema when the application starts.

```text
Browser (HTML, CSS, JavaScript)
             |
             | HTTPS + secure session cookie
             v
       FastAPI Application
        (Vercel Deployment)
             |
             | pg8000 + Parameterized SQL
             v
      Supabase PostgreSQL
       (Cloud Database)

Optional Integrations:
SMTP Email | OpenAI Responses API
```

## Database Design

PostgreSQL is the application database. Users, sessions, projects, milestones, tasks, and reminder records are stored in Supabase PostgreSQL.

The application uses SQL directly through pg8000 and does not use an ORM.

### Database Relationships

```text
users 1 ─────< auth_sessions
  |
  └──────────< projects 1 ─────< milestones
                         |
                         └─────< tasks 1 ─────< email_reminders
```

- One user can own many projects.
- A project can contain many milestones and tasks.
- A task may belong to a milestone.
- Each reminder belongs to a task and due date.
- Primary keys, foreign keys, unique indexes, check constraints, and indexes help preserve data integrity.

### How Database Storage Works

1. SQL files in the `sql/` folder define the database schema.
2. TaskSpring checks `schema_migrations` and applies each migration once.
3. `DATABASE_URL` connects normal application requests to Supabase using the Transaction Pooler.
4. `DATABASE_URL_UNPOOLED` is used for schema migrations.
5. FastAPI executes parameterized SQL through pg8000.
6. PostgreSQL stores and retrieves application records.
7. Passwords are stored as PBKDF2 hashes, and sessions are managed using secure cookies.

## Workflow

1. Create an account or sign in.
2. Create a project and optionally add milestones.
3. Add tasks with status, priority, due date, skills, and acceptance criteria.
4. Update tasks as work progresses.
5. Review project summaries and overall progress.
6. Use the optional AI Coach and email reminders when configured.

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming language |
| FastAPI | Backend application and REST API |
| Supabase | Managed database platform |
| PostgreSQL | Relational database |
| pg8000 | PostgreSQL database driver |
| HTML | Frontend structure |
| CSS | Frontend styling |
| JavaScript | Frontend functionality |
| SQL | Database schema and migrations |
| Vercel | Application deployment |
| SMTP | Optional email reminders |
| OpenAI API | Optional AI Coach |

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
├── vercel.json                  # Vercel configuration
└── VIDEO_DEMO.md                # Demo video information
```

## API Routes

| Method | Route | Purpose |
|---|---|---|
| POST | `/auth/signup` | Create an account |
| POST | `/auth/login` | Sign in |
| POST | `/auth/logout` | Sign out |
| GET | `/auth/me` | Get signed-in account |
| GET | `/health` | Check API and database connectivity |
| GET, POST | `/projects` | List or create projects |
| GET, PATCH, DELETE | `/projects/{project_id}` | Manage a project |
| GET, POST | `/projects/{project_id}/milestones` | Manage milestones |
| GET, POST | `/projects/{project_id}/tasks` | List or create tasks |
| GET, PATCH, DELETE | `/tasks/{task_id}` | Manage tasks |
| GET | `/projects/{project_id}/summary` | Get project progress |
| GET | `/projects/{project_id}/skills` | Get project skills |
| GET | `/portfolio/summary` | Get overall progress |
| GET | `/ai/status` | Check AI Coach configuration |
| POST | `/ai/chat` | Use the optional AI Coach |

Interactive API documentation is available at `/docs`. The OpenAPI schema is at `/api/schema.json`.

## Getting Started

### Requirements

- Git
- Python 3.11 or newer
- A Supabase account
- A Supabase project

### 1. Create a Supabase Project

1. Open the [Supabase Dashboard](https://supabase.com/dashboard).
2. Create a new project.
3. Choose a project name and region.
4. Set a strong database password.
5. Wait for database provisioning to finish.

### 2. Configure Database Connections

TaskSpring uses two database connection URLs:

- `DATABASE_URL`: Supabase Transaction Pooler URL for application requests.
- `DATABASE_URL_UNPOOLED`: Supabase Session Pooler URL or a reachable direct connection for database migrations.

Copy the connection strings from your Supabase dashboard. Replace the password placeholder with your actual database password, URL-encoding special characters where necessary.

### 3. Clone the Repository

Open PowerShell and run:

```powershell
git clone https://github.com/thota-sathwika/TaskSpring.git
cd TaskSpring
```

### 4. Configure Environment Variables

Create your local environment file:

```powershell
Copy-Item .env.example .env
```

Open `.env` and configure your Supabase database connection URLs.

Keep your `.env` file private. Never commit database passwords or API keys to GitHub.

## Running the Application Locally

### Backend Commands

**Step 1: Create a virtual environment**

```powershell
py -m venv .venv
```

**Step 2: Activate the virtual environment**

```powershell
.\.venv\Scripts\Activate.ps1
```

**Step 3: Install dependencies**

```powershell
py -m pip install -r requirements.txt
```

**Step 4: Start the FastAPI backend**

```powershell
py -m uvicorn app.main:app --reload
```

The backend runs at:

`http://127.0.0.1:8000`

### Frontend Commands

TaskSpring uses HTML, CSS, and JavaScript for its frontend. The frontend files are served by the FastAPI application, so a separate Node.js or npm development server is not required.

**Frontend files:**

- `web/index.html` – Main application interface.
- `web/app.js` – Frontend application logic.

**To access the frontend locally:**

Open the following address in your browser after starting the backend:

`http://127.0.0.1:8000`

The frontend communicates with the backend through HTTP API requests.

### Verify the Application

- Application: `http://127.0.0.1:8000`
- API health check: `http://127.0.0.1:8000/health`
- API documentation: `http://127.0.0.1:8000/docs`

## Verify Database Records

1. Open your Supabase project.
2. Select **Table Editor**.
3. Open tables such as `users`, `projects`, `milestones`, and `tasks`.
4. Create or update records through TaskSpring.
5. Refresh the corresponding Supabase table to verify that records are stored.

You can inspect migration history using:

```sql
SELECT name, applied_at
FROM public.schema_migrations
ORDER BY applied_at;
```

## Deploy on Vercel

1. Push the project to GitHub.
2. Open [Vercel](https://vercel.com/).
3. Import the TaskSpring GitHub repository.
4. Configure the environment variables under **Settings → Environment Variables**.
5. Add `DATABASE_URL` using the Supabase Transaction Pooler.
6. Add `DATABASE_URL_UNPOOLED` using the Supabase Session Pooler.
7. Add `DB_POOL_SIZE=1`.
8. Add `COOKIE_SECURE=true`.
9. Configure optional SMTP and OpenAI variables if needed.
10. Deploy the application.
11. Test the live application and database connection.

After deployment, check:

`https://task-spring-beryl.vercel.app/health`

## Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Supabase Transaction Pooler connection |
| `DATABASE_URL_UNPOOLED` | Database migration connection |
| `DB_POOL_SIZE` | Application database connection pool size |
| `COOKIE_SECURE` | Secure HTTPS session cookies |
| `PORT` | Application HTTP port |
| `CRON_SECRET` | Protects scheduled reminder endpoint |
| `SMTP_HOST` | SMTP server |
| `SMTP_PORT` | SMTP server port |
| `SMTP_USERNAME` | SMTP username |
| `SMTP_PASSWORD` | SMTP password |
| `SMTP_FROM` | Sender email address |
| `OPENAI_API_KEY` | Enables the AI Coach |
| `OPENAI_MODEL` | AI model used by the coach |

Never commit `.env`, `.env.local`, or real database credentials.

## Important Migration Note

The SQL migrations create the TaskSpring schema in the new Supabase project. They do not automatically copy existing records from a previous database. Export and import old records separately if you need to preserve them.

## Learning Outcomes

- Understanding relational database design using PostgreSQL.
- Working with primary keys, foreign keys, constraints, and indexes.
- Implementing database migrations using SQL.
- Building backend APIs using FastAPI.
- Connecting Python applications to Supabase PostgreSQL.
- Developing frontend interfaces using HTML, CSS, and JavaScript.
- Managing application authentication and sessions.
- Deploying a full-stack application using Vercel.

## 🚀 Live Demo

**Live Application:** [TaskSpring](https://task-spring-beryl.vercel.app/)

**API Health Check:** [Check Application Status](https://task-spring-beryl.vercel.app/health)

## 🎥 YouTube Demo

**Project Demonstration:** [Watch TaskSpring on YouTube](ADD_YOUR_YOUTUBE_VIDEO_LINK_HERE)

## 👨‍💻 Author

**THOTA SATHWIKA**

B.Tech CSE Student

GitHub: [thota-sathwika](https://github.com/thota-sathwika)
