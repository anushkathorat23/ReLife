require('dotenv').config();
const dns = require('dns');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');
const { sanitizeMiddleware } = require('./middleware/sanitizeMiddleware');
const { errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const repairRoutes = require('./routes/repairRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

dns.setServers(['8.8.8.8', '8.8.4.4']);

const allowedOrigins = new Set(
  [
    'http://localhost:5173',
    'https://relife-frontend.onrender.com',
    process.env.CLIENT_ORIGIN,
  ].filter(Boolean)
);

const app = express();

// Basic security & request parsing middleware
app.disable('x-powered-by');
app.use(
  cors({
    origin(origin, callback) {
      callback(null, Boolean(origin && allowedOrigins.has(origin)));
    },
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(sanitizeMiddleware);

// Health check & API routes
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'relife-api',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/repairs', repairRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 handler for undefined routes
app.use((req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
});

// Central error handler (must be registered last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`ReLife server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start ReLife server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
