'use strict';

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function notFound(req, res) {
  res.status(404).json({ error: 'Resource not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.type === 'entity.parse.failed') {
    message = 'Request body is not valid JSON';
  } else if (err.name && err.name.startsWith('SequelizeConnection')) {
    status = 503;
    message = 'Database is temporarily unavailable. Please retry.';
  } else if (status >= 500) {
    message = 'Something went wrong on the server';
  }

  if (status >= 500) console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  res.status(status).json({ error: message });
}

module.exports = { AppError, notFound, errorHandler };
