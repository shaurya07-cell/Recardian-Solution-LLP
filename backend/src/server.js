import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { buildAssistantSystemPrompt } from './assistant/knowledge.js';
import { config } from './config/env.js';
import { initSchemaAndDefaults } from './db/database.js';
import adminRoutes from './routes/adminRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import publicRoutes from './routes/publicRoutes.js';

initSchemaAndDefaults();
// Warm and validate assistant knowledge block at startup
buildAssistantSystemPrompt();

const app = express();

app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);
app.use(cookieParser());

// Dedicated AI chat endpoint with tighter 32kb body limit before global 1mb parser
app.use('/api/chat', chatRoutes);

app.use(express.json({ limit: '1mb' }));

// Uploaded media files
app.use('/uploads', express.static(config.uploadsDir));

// API routes
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Optional production static frontend serving if built
const frontendDist = path.resolve(config.backendRoot, '../frontend/dist');
if (config.isProd && fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  const status = err.status || 400;
  res.status(status).json({ error: err.message || 'Unexpected server error.' });
});

app.listen(config.port, () => {
  console.log(`Recardian backend running at http://localhost:${config.port}`);
});
