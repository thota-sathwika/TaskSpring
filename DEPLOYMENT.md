# Deploying TaskSpring with Supabase and Vercel

TaskSpring is a FastAPI web application. Vercel hosts the Python application, and Supabase hosts the managed PostgreSQL database. The backend connects to PostgreSQL with `pg8000`; the browser does not connect directly to the database.

## Supabase connection settings

In the Supabase Dashboard, open your project and select **Connect**. Configure:

- `DATABASE_URL`: Supabase **Transaction pooler** connection URI (normally port `6543`) for application queries.
- `DATABASE_URL_UNPOOLED`: Supabase **Session pooler** connection URI (normally port `5432`) for schema migrations. A direct connection can be used if it is reachable from the deployment network.

Use the complete URI provided by Supabase, including `sslmode=require`. Do not commit either URI. The database password is a secret.

The transaction pooler is suitable for short-lived serverless application connections. The migration runner uses one short-lived connection for schema changes, so use the session pooler or a reachable direct connection for `DATABASE_URL_UNPOOLED`.

## Deploy on Vercel

1. Push the project to GitHub and import the repository in Vercel (**Add New → Project**).
2. Keep the repository root as the Root Directory. Vercel detects the FastAPI application in `app/main.py`.
3. Add the following environment variables in Vercel project settings:
   - `DATABASE_URL` — Supabase Transaction pooler URI.
   - `DATABASE_URL_UNPOOLED` — Supabase Session pooler URI or reachable direct URI.
   - `COOKIE_SECURE=true`.
   - `DB_POOL_SIZE=1`.
   - `CRON_SECRET` — a long random secret if scheduled reminders are enabled.
4. Optionally add SMTP settings for reminder emails and `OPENAI_API_KEY` for the AI Coach.
5. Redeploy after adding the variables.
6. Visit `/health` on the deployed domain. It should return an `ok` status when the database is reachable.
7. Register a test account and create a project. Confirm that its records appear in Supabase **Table Editor**.

On application startup, TaskSpring creates `schema_migrations` and applies each SQL migration in `sql/` once. Vercel may start more than one function instance; the migration runner records applied migration names so subsequent starts skip them. For a production system with concurrent first deployments, run migrations once before directing user traffic.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase Transaction pooler connection URI |
| `DATABASE_URL_UNPOOLED` | Supabase Session pooler or direct connection URI for migrations |
| `DB_POOL_SIZE` | Application connection pool size; use `1` on Vercel as a conservative starting point |
| `COOKIE_SECURE` | Set to `true` for HTTPS production |
| `CRON_SECRET` | Protects the scheduled reminder endpoint |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM` | Optional email delivery settings |
| `SMTP_USE_TLS`, `SMTP_USE_SSL` | SMTP encryption settings |
| `EMAIL_REMINDER_DAYS` | Reminder lead time; defaults to one day |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Optional AI Coach configuration |

## Scheduled reminders

Vercel functions do not run continuously, so the in-process email loop is disabled there. `vercel.json` schedules `/internal/cron/email-reminders` daily at 03:30 UTC. Configure `CRON_SECRET` in Vercel; the route checks the bearer token and fails closed if the secret is missing or incorrect.

## Data migration from an existing database

Creating the Supabase project and applying the SQL migrations creates the schema, but it does not copy existing records from Neon or another PostgreSQL database. If you need to preserve existing accounts and projects, take a database backup and export/import the data separately. Verify the imported data and sequence values before switching production traffic. Do not delete the old database until the Supabase copy is verified.

## Security notes

- Keep database connection strings and passwords in Vercel environment variables or a local `.env` file that is excluded from Git.
- Never put a database password or Supabase service-role key in browser JavaScript.
- The browser communicates with FastAPI; FastAPI connects to Supabase PostgreSQL.
- Use HTTPS and `COOKIE_SECURE=true` in production.
