const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

router.get('/summary', async (req, res, next) => {
  try {
    const db = await getDb();

    const dashboard = await db.all(
      `SELECT
         u.id AS user_id,
         u.name AS name,
         COALESCE(SUM(CASE WHEN ws.session_date = date('now','localtime') THEN ws.total_minutes END), 0) AS total_today_minutes,
         COALESCE(SUM(ws.total_minutes), 0) AS total_all_time_minutes
       FROM users u
       LEFT JOIN work_sessions ws
         ON ws.user_id = u.id
         AND ws.total_minutes IS NOT NULL
       GROUP BY u.id
       ORDER BY u.name`
    );

    const last7DaysByDay = await db.all(
      `SELECT
         ws.session_date AS date,
         COALESCE(SUM(ws.total_minutes), 0) AS minutes
       FROM work_sessions ws
       WHERE ws.total_minutes IS NOT NULL
         AND ws.session_date >= date('now','localtime','-6 days')
       GROUP BY ws.session_date
       ORDER BY ws.session_date`
    );

    const last7DaysByUser = await db.all(
      `SELECT
         u.id AS user_id,
         u.name AS name,
         COALESCE(SUM(ws.total_minutes), 0) AS minutes
       FROM users u
       LEFT JOIN work_sessions ws
         ON ws.user_id = u.id
         AND ws.total_minutes IS NOT NULL
         AND ws.session_date >= date('now','localtime','-6 days')
       GROUP BY u.id
       ORDER BY minutes DESC, u.name`
    );

    // Approximate distribution: bucket a session's minutes into the hour it started.
    const todayByHour = await db.all(
      `SELECT
         CAST(strftime('%H', start_time) AS INTEGER) AS hour,
         COALESCE(SUM(total_minutes), 0) AS minutes
       FROM work_sessions
       WHERE total_minutes IS NOT NULL
         AND session_date = date('now','localtime')
       GROUP BY CAST(strftime('%H', start_time) AS INTEGER)
       ORDER BY hour`
    );

    res.json({
      dashboard,
      last7DaysByDay,
      last7DaysByUser,
      todayByHour
    });
  } catch (err) {
    next(err);
  }
});

router.get('/user/:id', async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!userId) return res.status(400).json({ error: 'Invalid user id' });

    const db = await getDb();

    const user = await db.get('SELECT id, name FROM users WHERE id = ?', userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const sessions = await db.all(
      `SELECT id, start_time, end_time, total_minutes, session_date
       FROM work_sessions
       WHERE user_id = ?
       ORDER BY start_time DESC
       LIMIT 200`,
      userId
    );

    const totals = await db.get(
      `SELECT
         COALESCE(SUM(CASE WHEN session_date = date('now','localtime') THEN total_minutes END), 0) AS total_today_minutes,
         COALESCE(SUM(total_minutes), 0) AS total_all_time_minutes
       FROM work_sessions
       WHERE user_id = ?
         AND total_minutes IS NOT NULL`,
      userId
    );

    res.json({ user, totals, sessions });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
