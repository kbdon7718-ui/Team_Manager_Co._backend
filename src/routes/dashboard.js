const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

router.get('/summary', async (req, res, next) => {
  try {
    const db = await getDb();

    const rows = await db.all(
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

    res.json({ users: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
