
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './config.js';
import { connectDB } from './config/db.js';
import { load } from './db.js';

import invoices from './routes/invoices.js';
import misc from './routes/misc.js';

const app = express();

// Middleware
app.use(cors({
  origin: config.frontendUrl || 'http://localhost:5173'
}));

app.use(express.json({ limit: '1mb' }));

// API routes
app.use('/api/invoices', invoices);
app.use('/api', misc);

// Production frontend serving
const dist = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'frontend',
  'dist'
);

if (fs.existsSync(dist)) {
  app.use(express.static(dist));

  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'));
  });
}

// 404 handler
app.use('/api', (_req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found'
  });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Backend Error:', err);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: 'File is larger than 10MB.'
    });
  }

  const status = Number.isInteger(err.status) &&
    err.status >= 400 &&
    err.status < 600
    ? err.status
    : 500;

  res.status(status).json({
    success: false,
    error: status >= 500 && config.nodeEnv === 'production'
      ? 'Internal server error'
      : err.message || 'Something went wrong'
  });
});

// Connect database and start server
async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();

    // Initialize database and migrate existing JSON data
    await load();

    // Start Express server
    app.listen(config.port, () => {
      console.log(
        `Invoice AI API running on http://localhost:${config.port}`
      );
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
}

startServer();
