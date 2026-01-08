const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

 function toIsoLocalDateTime(sqliteDateTime) {
   if (!sqliteDateTime || typeof sqliteDateTime !== 'string') return sqliteDateTime;
   return sqliteDateTime.includes('T') ? sqliteDateTime : sqliteDateTime.replace(' ', 'T');
 }

 function normalizeSession(session) {
   if (!session) return session;
   return {
     ...session,
     start_time: toIsoLocalDateTime(session.start_time),
     end_time: toIsoLocalDateTime(session.end_time)
   };
 }

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  err.expose = true;
  return err;
}

router.get('/active', async (req, res, next) => {
  try {
    const userId = Number(req.query.user_id);
    if (!userId) throw badRequest('user_id is required');

    const db = await getDb();

    const session = await db.get(
      `SELECT id, user_id, start_time, end_time, total_minutes, session_date
       FROM work_sessions
       WHERE user_id = ? AND end_time IS NULL
       ORDER BY start_time DESC
       LIMIT 1`,
      userId
    );

    res.json({ active: Boolean(session), session: normalizeSession(session) || null });
  } catch (err) {
    next(err);
  }
});

router.post('/start', async (req, res, next) => {
  try {
    const userId = Number(req.body?.user_id);
    if (!userId) throw badRequest('user_id is required');

    const db = await getDb();

    const user = await db.get('SELECT id FROM users WHERE id = ?', userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    try {
      // The partial unique index guarantees no overlap per user.
      const result = await db.run(
        `INSERT INTO work_sessions (user_id, start_time, session_date)
         VALUES (?, datetime('now','localtime'), date('now','localtime'))`,
        userId
      );

      const session = await db.get(
        `SELECT id, user_id, start_time, end_time, total_minutes, session_date
         FROM work_sessions
         WHERE id = ?`,
        result.lastID
      );

      return res.status(201).json({ session: normalizeSession(session) });
    } catch (err) {
      if (String(err?.message || '').includes('SQLITE_CONSTRAINT')) {
        return res.status(409).json({ error: 'Active work session already exists' });
      }
      throw err;
    }
  } catch (err) {
    next(err);
  }
});

router.post('/end', async (req, res, next) => {
  try {
    const userId = Number(req.body?.user_id);
    if (!userId) throw badRequest('user_id is required');

    const db = await getDb();

    const activeSession = await db.get(
      `SELECT id, start_time
       FROM work_sessions
       WHERE user_id = ? AND end_time IS NULL
       ORDER BY start_time DESC
       LIMIT 1`,
      userId
    );

    if (!activeSession) {
      return res.status(409).json({ error: 'No active work session to end' });
    }

    // Compute minutes in SQL to keep backend authoritative.
    await db.run(
      `UPDATE work_sessions
       SET end_time = datetime('now','localtime'),
           total_minutes = CAST((strftime('%s', datetime('now','localtime')) - strftime('%s', start_time)) / 60 AS INTEGER)
       WHERE id = ? AND end_time IS NULL`,
      activeSession.id
    );

    const session = await db.get(
      `SELECT id, user_id, start_time, end_time, total_minutes, session_date
       FROM work_sessions
       WHERE id = ?`,
      activeSession.id
    );

    res.json({ session: normalizeSession(session) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
