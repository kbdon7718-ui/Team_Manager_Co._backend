require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const usersRouter = require('./routes/users');
const workRouter = require('./routes/work');
const dashboardRouter = require('./routes/dashboard');
const analyticsRouter = require('./routes/analytics');

const app = express();

app.use(helmet());
app.use(express.json());
app.use(morgan('combined'));

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(
  cors({
    origin: corsOrigin === '*' ? '*' : corsOrigin.split(',').map((o) => o.trim()),
    credentials: false
  })
);

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/users', usersRouter);
app.use('/work', workRouter);
app.use('/dashboard', dashboardRouter);
app.use('/analytics', analyticsRouter);

// Fallback 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Centralized error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.expose ? err.message : 'Internal server error';

  if (process.env.NODE_ENV !== 'production') {
    // Helpful for local debugging
    // eslint-disable-next-line no-console
    console.error(err);
  }

  res.status(status).json({ error: message });
});

const port = Number(process.env.PORT || 8080);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`API listening on port ${port}`);
});
