// Express application: security middleware, CORS, body parsing, routes.
// (Kept separate from server.js so it can be imported by tests later.)
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { kindergartensRouter } from './routes/kindergartens.js';
import { resourcesRouter } from './routes/resources.js';
import { meRouter } from './routes/me.js';

export function createApp() {
  const app = express();

  // Trust Azure's reverse proxy so req.ip / req.protocol reflect the client.
  if (config.trustProxy) app.set('trust proxy', 1);

  // Security HTTP headers (CSP, HSTS, X-Content-Type-Options, etc.).
  // Allow the SPA assets and Google Fonts when serving the built frontend.
  app.use(
    helmet({
      contentSecurityPolicy: config.webDist
        ? {
            directives: {
              ...helmet.contentSecurityPolicy.getDefaultDirectives(),
              'style-src': ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
              'font-src': ["'self'", 'https://fonts.gstatic.com'],
              'connect-src': ["'self'"],
            },
          }
        : undefined,
    })
  );

  // Cross-Origin Resource Sharing: only allow the known frontend origins.
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    })
  );

  // Parse JSON bodies, with a size limit to blunt large-payload abuse.
  app.use(express.json({ limit: '100kb' }));

  // Request logging (concise in production).
  app.use(morgan(config.env === 'production' ? 'combined' : 'dev'));

  // Basic rate limiting across the API surface.
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // Routes
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/me', meRouter);
  app.use('/api/kindergartens', kindergartensRouter);
  app.use('/api/kindergartens/:kid', resourcesRouter);

  // Unknown API routes -> JSON 404 (before the SPA catch-all).
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // In production, serve the built SPA and let client-side routing handle paths.
  if (config.webDist) {
    app.use(express.static(config.webDist));
    app.get('*', (_req, res) => res.sendFile(path.join(config.webDist, 'index.html')));
  } else {
    app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  }

  // Central error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: 'Internal server error' });
  });

  return app;
}
