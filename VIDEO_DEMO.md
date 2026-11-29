# TaskSpring YouTube demo outline and narration

Suggested length: 3–4 minutes. Record the browser at `http://127.0.0.1:8000/`, then sign in and open the dashboard. Keep the API terminal visible only when showing startup. Use fictional project data. Do not show database passwords, `.env` values, or other personal information.

## 1. Opening (15–20 seconds)

**Show:** the TaskSpring sign-in page, then the project dashboard after signing in.

**Say:** “Hi, this is TaskSpring, a project and task tracker I built with FastAPI and PostgreSQL. It gives each account a private workspace to organize projects, track tasks, and see progress in one place.”

## 2. Create and name a project (25–35 seconds)

**Show:** click **New project**, enter `Website refresh`, add a short description, and create it. Briefly show **Rename** for the selected project.

**Say:** “Work starts with a project. Each project can have its own description, milestones, and tasks. Project data is stored in PostgreSQL.”

## 3. Add and update tasks (45–60 seconds)

**Show:** add `Draft the landing page`, enter skills such as `UX design, Figma`, define one acceptance criterion, choose a priority and due date, then add another task. Change one task from **To do** to **In progress**, and mark a task **Done**.

**Say:** “Tasks have descriptions, the skills needed to complete them, acceptance criteria, due dates, priorities, and a workflow status: to do, in progress, blocked, or done. Updating a status refreshes the project totals and completion percentage. With SMTP configured, TaskSpring emails the project owner's account one day before an open task is due.”

## 4. Show portfolio totals, learning paths, and the skill map (40–50 seconds)

**Show:** point out total, completed, and remaining projects. Explain the completion rule, then show the per-skill progress map and role suggestions with next skills.

**Say:** “The portfolio overview counts projects that have all tasks done and projects that still need work. The skill map rolls up the skills in my tasks, and the learning opportunities section suggests possible role pathways and skills to explore next. These are based on task tags, not a formal assessment of my ability.”

## 5. Ask the AI Coach (25–35 seconds)

**Show:** ask the coach, “What should I work on next?” and briefly point out its answer uses this project's task context.

**Say:** “The optional AI Coach uses the selected project's tasks to suggest a next step. The API key stays on the server, and the chat isn't saved in TaskSpring. The project context is sent to OpenAI to generate each answer.”

## 6. Explain PostgreSQL and the API (35–45 seconds)

**Show:** pgAdmin with the `projects`, `milestones`, `tasks`, and `email_reminders` tables. Optionally show `/docs` in a second browser tab.

**Say:** “PostgreSQL is the only database. Accounts own projects, and projects relate to tasks and milestones through foreign keys. Passwords are stored as salted hashes, and session tokens are stored as hashes. FastAPI serves the dashboard and REST API, while pg8000 connects it to PostgreSQL. The API documentation is available at `/docs`.”

## 7. Closing (10 seconds)

**Say:** “That’s TaskSpring: a project tracker with private accounts, a browser dashboard, a REST API, and PostgreSQL storage. Thanks for watching.”

## Before recording

- Start the PostgreSQL service and API, then open `/` and sign in.
- Create a small fictional demo project and a few tasks beforehand, or create them during the recording.
- Refresh the page if you changed code while the API was running.
- Keep `.env`, passwords, account names, and unrelated desktop content off-screen.
