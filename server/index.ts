import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { runMigrations } from './database/migrations';
import { getConfig, runInitialSync, getSyncStatus } from './services/syncService';
import { initScheduler } from './services/scheduler';
import { zafronix } from './services/zafronixService';
import { adminAuth } from './middleware/adminAuth';
import { errorHandler } from './middleware/errorHandler';

import fixturesRouter from './routes/fixtures';
import standingsRouter from './routes/standings';
import teamsRouter from './routes/teams';
import matchRouter from './routes/match';
import statsRouter from './routes/stats';
import wallchartRouter from './routes/wallchart';
import adminRouter from './routes/admin';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:4173'] }));
app.use(express.json());

// API routes
app.use('/api/fixtures', fixturesRouter);
app.use('/api/standings', standingsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/match', matchRouter);
app.use('/api/stats', statsRouter);
app.use('/api/wallchart', wallchartRouter);
app.use('/api/sync/status', adminAuth, (_req, res) => {
  res.json({ data: getSyncStatus() });
});
app.use('/api/admin', adminAuth, adminRouter);

// Serve built client in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
  });
}

app.use(errorHandler);

async function bootstrap() {
  runMigrations();

  // Test Zafronix connectivity
  const apiOk = await zafronix.testConnectivity();
  if (!apiOk) {
    console.warn('[Bootstrap] Zafronix API unreachable — serving from DB cache');
  } else {
    console.log('[Bootstrap] Zafronix API connected');
  }

  const initialSyncDone = getConfig('initial_sync_done');
  if (!initialSyncDone && apiOk) {
    console.log('[Bootstrap] Running initial sync...');
    runInitialSync().catch(err => console.error('[Bootstrap] Initial sync error:', err));
  }

  initScheduler();

  app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
    console.log(`[Server] Zafronix connected: ${apiOk}`);
    console.log(`[Server] Initial sync done: ${!!initialSyncDone}`);
  });
}

bootstrap();
