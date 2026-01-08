PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS work_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  total_minutes INTEGER,
  session_date TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Prevent multiple active sessions per user (end_time is NULL means active)
CREATE UNIQUE INDEX IF NOT EXISTS idx_work_sessions_one_active_per_user
ON work_sessions(user_id)
WHERE end_time IS NULL;

CREATE INDEX IF NOT EXISTS idx_work_sessions_user_date
ON work_sessions(user_id, session_date);

CREATE INDEX IF NOT EXISTS idx_work_sessions_date
ON work_sessions(session_date);
