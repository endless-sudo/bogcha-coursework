// Entry point: binds the HTTP server to the configured port.
import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(`Bogcha API listening on http://localhost:${config.port} (${config.env})`);
  console.log(`Health check: http://localhost:${config.port}/api/health`);
});
