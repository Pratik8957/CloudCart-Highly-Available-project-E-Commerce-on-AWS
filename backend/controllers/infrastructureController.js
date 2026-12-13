'use strict';
const os = require('os');
const { sequelize } = require('../models');
const { getIdentity } = require('../services/instanceMetadata');

async function instanceInfo(req, res) {
  const uptime = {
    appUptimeSeconds: Math.floor(process.uptime()),
    instanceUptimeSeconds: Math.floor(os.uptime()),
    servedAt: new Date().toISOString(),
  };
  try {
    res.json({ ...(await getIdentity()), ...uptime });
  } catch (error) {
    // Deliberately no fallback values: this endpoint only reports real metadata.
    console.warn('[imds]', error.message);
    res.status(503).json({ error: 'EC2 instance metadata is unavailable (is this running on EC2?)', ...uptime });
  }
}

async function databaseIsUp() {
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 2000); });
  try {
    await Promise.race([sequelize.authenticate(), timeout]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// The ALB calls /api/health. It stays 200 while Express is serving, even if the database is
// failing over; otherwise a short RDS failover would make the ASG replace every instance.
// Use /api/health?deep=1 to get 503 when the database is unreachable.
async function health(req, res) {
  const up = await databaseIsUp();
  const status = !up && req.query.deep === '1' ? 503 : 200;
  res.status(status).json({
    status: up ? 'ok' : 'degraded',
    database: up ? 'up' : 'down',
    uptimeSeconds: Math.floor(process.uptime()),
  });
}

module.exports = { instanceInfo, health };
