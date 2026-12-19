import express from 'express';
import { pool } from './config/database.js';
import { validateAccessToken } from './middleware/auth.middleware.js';
import authRoutes from './routes/auth.routes.js';
import { errorHandler } from './middleware/error.middleware.js';
import usersRoutes from './routes/users.routes.js';
import cors from 'cors';

const app = express();
// Global middleware
app.use(
  cors({
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Global middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(errorHandler);

// Health check endpoint
app.get('/api/v1/health', async (_req, res) => {
  try {
    // Verify database connectivity
    await pool.query('SELECT 1');

    return res.status(200).json({
      success: true,
      data: {
        application: 'healthy',
        database: 'healthy'
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Health check failed:', error);

    return res.status(503).json({
      success: false,
      data: {
        application: 'healthy',
        database: 'unavailable'
      },
      timestamp: new Date().toISOString()
    });
  }
});

app.get('/api/v1/auth/test', validateAccessToken, (_req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Access token validated successfully'
  });
});

// Protected endpoint - requires an existing active ResolveHQ user

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use(errorHandler);

export default app;