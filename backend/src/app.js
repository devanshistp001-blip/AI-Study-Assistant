import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { errorHandler } from './middleware/errorHandler.js';

// Import routes
import authRoutes from './routes/auth.js';
import notesRoutes from './routes/notes.js';
import questionsRoutes from './routes/questions.js';
import mcqsRoutes from './routes/mcqs.js';
import chatRoutes from './routes/chat.js';
import historyRoutes from './routes/history.js';

const app = express();

// Middleware
app.use(helmet());

const configuredOrigins = [
  ...(process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  process.env.RENDER_EXTERNAL_URL,
].filter(Boolean);

app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    const allowed = configuredOrigins.includes(origin)
      || /^https:\/\/[^/]+\.(?:replit\.dev|replit\.app|repl\.co)$/.test(origin);

    callback(allowed ? null : new Error('Origin not allowed by CORS'), allowed ? origin : false);
  },
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/questions', questionsRoutes);
app.use('/api/mcqs', mcqsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/history', historyRoutes);

// Health check route
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
  });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(__dirname, '../../frontend/dist');

if (process.env.NODE_ENV === 'production' && fs.existsSync(frontendDist)) {
  const assetsDir = path.resolve(frontendDist, 'assets');

  app.use('/assets', express.static(assetsDir, {
    fallthrough: false,
    index: false,
  }));

  app.use(express.static(frontendDist));

  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path === '/api' || req.path.startsWith('/api/')) {
      next();
      return;
    }

    if (req.path.startsWith('/assets/') || /\.(?:js|mjs|css|map|json|ico|png|jpe?g|gif|svg|webp|woff2?|ttf|eot)$/i.test(req.path)) {
      next();
      return;
    }

    res.sendFile(path.resolve(frontendDist, 'index.html'));
  });
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Error handler middleware
app.use(errorHandler);

export default app;
