'use strict';
require('dotenv').config({ quiet: true });

const app = require('./app');
const { sequelize } = require('./models');
const { initializeDatabase } = require('./scripts/seed');

const PORT = Number(process.env.PORT || 3000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function prepareDatabase(attempts = 30) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await sequelize.authenticate();
      await initializeDatabase();
      return;
    } catch (error) {
      console.error(`[startup] database not ready (attempt ${attempt}/${attempts}): ${error.message}`);
      if (attempt >= attempts) throw error;
      await sleep(5000);
    }
  }
}

async function start() {
  await prepareDatabase();

  const server = app.listen(PORT, '0.0.0.0', (error) => {
    if (error) throw error;
    console.log(`CloudCart listening on port ${PORT} (region: ${process.env.AWS_REGION || 'not set'})`);
  });
  // Must be longer than the ALB idle timeout (60 s), otherwise the ALB can return random 502 errors.
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    setTimeout(() => process.exit(1), 10000).unref();
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
    server.closeIdleConnections();
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  console.error('[startup] fatal:', error);
  process.exit(1);
});
