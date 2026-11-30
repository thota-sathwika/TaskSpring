# TaskSpring YouTube demo outline and narration

Suggested length: 4–5 minutes. Record the deployed TaskSpring site and Supabase Dashboard. Use fictional demo data. Do not show database passwords, connection strings, API keys, `.env` values, or personal information.

## 1. Opening (15–20 seconds)

**Show:** the TaskSpring sign-in page, then the project dashboard after signing in.

**Say:** “Hi, this is TaskSpring, a project and task tracker I built with FastAPI and Supabase PostgreSQL. It gives each account a private workspace to organize projects, track tasks, and see progress in one place.”

## 2. Create a project (25–35 seconds)

**Show:** click **New project**, enter `Website refresh`, add a short description, and create it. Briefly show **Rename** for the selected project.

**Say:** “Work starts with a project. Each project can have its own description, milestones, and tasks. The application stores this information in a hosted Supabase PostgreSQL database.”

## 3. Add and update tasks (45–60 seconds)

**Show:** add `Draft the landing page`, enter skills such as `UX design, Figma`, define one acceptance criterion, choose a priority and due date, then add another task. Change one task from **To do** to **In progress**, and mark a task **Done**.

**Say:** “Tasks have descriptions, skills, acceptance criteria, due dates, priorities, and workflow status. Updating a status refreshes the project totals and completion percentage.”

## 4. Show progress and learning features (35–45 seconds)

**Show:** point out total, completed, and remaining projects. Show the per-skill progress map and learning opportunities.

**Say:** “The portfolio overview shows project progress. The skill map rolls up the skills in my tasks, and the learning opportunities section suggests possible role pathways and skills to explore next.”

## 5. Show the live Supabase database (60–75 seconds)

**Show:** open the Supabase Dashboard for the TaskSpring project. Select **Table Editor**. Open `users`, `projects`, `milestones`, and `tasks`. Refresh the relevant table after creating a record in the app. Show the new row and the matching project or task name. You may also open **SQL Editor** and run:

```sql
SELECT id, display_name, email, created_at
FROM public.users
ORDER BY created_at DESC;

SELECT id, owner_id, name, created_at
FROM public.projects
ORDER BY created_at DESC;

SELECT id, project_id, milestone_id, title, status, priority
FROM public.tasks
ORDER BY created_at DESC;
```

**Say:** “This is the live Supabase database connected to TaskSpring. When I create a project or task in the website, FastAPI sends the SQL query to Supabase PostgreSQL. I can verify the actual records here in the Table Editor and query them using SQL.”

**Recording safety:** use a demo account and fictional records. Do not expose the database password, connection URI, API keys, or private user data. The `users` table contains email addresses, so use a test account and avoid showing real user records.

## 6. Explain the architecture (25–35 seconds)

**Show:** a simple architecture slide or the README architecture section.

**Say:** “The frontend is built with HTML, CSS, and JavaScript. FastAPI handles authentication and application requests. The backend connects to Supabase PostgreSQL using pg8000. Vercel hosts the application, while Supabase manages the cloud database.”

## 7. Closing (10 seconds)

**Say:** “That’s TaskSpring: a project tracker with private accounts, a browser dashboard, a REST API, and a live Supabase PostgreSQL database. Thanks for watching.”

## Before recording

- Confirm the deployed `/health` endpoint reports a successful database connection.
- Sign in with a dedicated demo account.
- Create a fictional project, milestone, and a few tasks.
- Keep the Supabase Table Editor ready in another browser tab.
- Refresh the tables after creating records so the live rows are visible.
- Hide database passwords, connection strings, email addresses belonging to real users, and unrelated desktop content.
