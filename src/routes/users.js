const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const db = await getDb();
    const users = await db.all('SELECT id, name FROM users ORDER BY name');
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
