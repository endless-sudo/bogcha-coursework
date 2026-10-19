// Health endpoint: confirms the API is up and whether the database is reachable.
// Used for monitoring and as a simple "is it running?" check in the browser.
import { Router } from 'express';
import { ping } from '../db.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  let db = 'down';
  try {
    db = (await ping()) ? 'ok' : 'down';
  } catch {
    db = 'down';
  }
  const healthy = db === 'ok';
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    db,
    time: new Date().toISOString(),
  });
});
