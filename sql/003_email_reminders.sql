CREATE TABLE IF NOT EXISTS email_reminders (
    task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    due_date DATE NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (task_id, due_date)
);
