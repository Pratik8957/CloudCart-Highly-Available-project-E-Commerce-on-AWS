'use strict';
const path = require('path');
const express = require('express');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const infrastructureRoutes = require('./routes/infrastructureRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const FRONTEND = path.join(__dirname, '..', 'frontend');
const PAGES = ['index', 'products', 'product', 'cart', 'checkout', 'success'];

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  next();
});

// API responses must never be cached, or the instance demo would show stale data.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', express.json({ limit: '20kb' }));
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api', infrastructureRoutes);

// Through CloudFront, /static/* comes from S3. This serves the same files locally and via the ALB.
for (const folder of ['css', 'js', 'assets']) {
  app.use(`/static/${folder}`, express.static(path.join(FRONTEND, folder)));
}

app.get('/', (req, res) => res.sendFile('index.html', { root: FRONTEND }));
for (const page of PAGES) {
  app.get(`/${page}.html`, (req, res) => res.sendFile(`${page}.html`, { root: FRONTEND }));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
