-- MySQL-compatible schema (optional).
-- If you deploy on SQLite, use backend/sql/schema.sql instead.

CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE work_sessions (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  start_time DATETIME NOT NULL,
  end_time DATETIME NULL,
  total_minutes INT NULL,
  session_date DATE NOT NULL,
  CONSTRAINT fk_work_sessions_user
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_work_sessions_user_date ON work_sessions(user_id, session_date);
CREATE INDEX idx_work_sessions_date ON work_sessions(session_date);
