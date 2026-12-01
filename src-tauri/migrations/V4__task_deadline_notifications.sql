-- Tracks the last time a task's approaching/overdue deadline was notified,
-- separately from follow_ups.notified_at. Additive only.
ALTER TABLE tasks ADD COLUMN deadline_notified_at TEXT;
