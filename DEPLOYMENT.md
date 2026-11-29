# Deploying TaskSpring

TaskSpring is a single web service: FastAPI serves the dashboard and API, and PostgreSQL stores accounts, sessions, projects, and tasks. `Dockerfile` packages the web service; use a managed PostgreSQL database for a hosted demo.

## Required deployment settings

Configure these values in the hosting provider's service settings:

- `DATABASE_URL`: the provider's PostgreSQL connection URL. Use a private/internal connection URL when the provider offers one.
- `DATABASE_URL_UNPOOLED`: optional direct PostgreSQL URL for schema migrations when the application URL is pooled. Neon provides this separately; migrations use it when present and otherwise fall back to `DATABASE_URL`.
- `COOKIE_SECURE`: `true` for the HTTPS deployment.
- `DB_POOL_SIZE`: optional; defaults to `8`. Keep this compatible with the database's connection limit and the number of app instances.
- `PORT`: supplied by many hosts; the container reads it and defaults to `8000`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM`: SMTP relay settings required to deliver deadline emails. Keep the password in the host's secret settings.
- `SMTP_USE_TLS`: defaults to `true` for STARTTLS; set `SMTP_USE_SSL=true` for an implicit TLS SMTP service.
- `EMAIL_REMINDER_DAYS`: defaults to `1`, so an open task's owner receives one reminder the day before its due date.
- `EMAIL_REMINDER_POLL_SECONDS`: defaults to `900` (15 minutes).
- `OPENAI_API_KEY`: optional. Set it as a secret to enable the AI Coach.
- `OPENAI_MODEL`: optional; defaults to `gpt-6-luna` and can be changed if your API account uses another model.

Do not use the local development password from `compose.yaml` for a hosted database. Store the hosted URL in the provider's secret/environment settings, not in source control.

## Generic container deployment

1. Push this project to the Git provider used by your host.
2. Create a managed PostgreSQL database and a Docker web service from the repository root.
3. Set the required environment variables above. The database URL must be reachable from the web service.
4. Deploy the service. On startup, TaskSpring applies the SQL migrations in `sql/` and serves the sign-in page at `/`.
5. Open the service's HTTPS URL, create an account, and use the dashboard. `/health` checks database connectivity; `/docs` is the developer API reference.

## Deploy on Vercel

Vercel detects the FastAPI app in `app/main.py` and deploys it as a Python Function. PostgreSQL is a separate managed service. Use the pooled connection URL in `DATABASE_URL` for app requests and the direct connection URL in `DATABASE_URL_UNPOOLED` for SQL migrations; enable TLS (`sslmode=require`) in both URLs when required by the provider.

1. Push the project files to your GitHub repository. `.env`, `.env.local`, and `.venv` are ignored by Git.
2. In Vercel, choose **Add New → Project**, import the GitHub repository, and keep the project root as the Root Directory. Let Vercel detect FastAPI; no Docker setup is needed.
3. Add a PostgreSQL database through a Vercel Marketplace integration (for example, Neon). Set the pooled connection URL as `DATABASE_URL` and the direct connection URL as `DATABASE_URL_UNPOOLED` in Vercel's environment variables. Neon CLI `env pull` provides both values for local development.
4. Add `COOKIE_SECURE=true`, `DB_POOL_SIZE=1`, and `CRON_SECRET` as environment variables. Add `OPENAI_API_KEY` to enable the coach, and the SMTP variables to enable email delivery. Keep all secrets in Vercel, not in GitHub.
5. Deploy, then check `https://YOUR-VERCEL-DOMAIN/health` and create an account.

Vercel functions do not run continuously, so the in-process email loop is disabled there. `vercel.json` schedules the protected `/internal/cron/email-reminders` endpoint daily at 03:30 UTC. Vercel calls it with `Authorization: Bearer <CRON_SECRET>`; the route fails closed if the secret is missing or does not match. The endpoint sends reminders for tasks due the following day.

The platform's HTTPS URL should be used for browser access. `COOKIE_SECURE=true` ensures the session cookie is only sent over HTTPS.

Deadline reminders are sent to the email address on the project owner's account. Configure a working SMTP relay to enable delivery; without SMTP settings, the app keeps working and logs that email reminders are disabled. Reminder delivery is recorded in PostgreSQL so the same task and due date are not emailed repeatedly.

When enabled, the AI Coach sends the selected project's task context and the user's message to OpenAI's Responses API. The API key must stay in the host's secret settings. Chat history is held in the browser page and isn't stored in TaskSpring. OpenAI API usage may be billed separately from ChatGPT.

## Run both services locally with Compose

```sh
docker compose up --build
```

Open http://127.0.0.1:8000/ after both services report healthy. PostgreSQL data is kept in the `postgres_data` Docker volume.

To enable reminders in Compose, copy `.env.example` to `.env`, enter the SMTP settings, and start Compose again. Never commit `.env` or publish the SMTP password.

## Demo readiness notes

This deployment setup is intended for a portfolio/demo deployment. Before using TaskSpring for real user accounts, add email verification, account recovery, and login rate limiting, and review the hosting provider's backup and database-access settings.
