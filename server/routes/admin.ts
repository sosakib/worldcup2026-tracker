import { Router, Request, Response } from 'express';
import { runInitialSync, getSyncStatus, setConfig } from '../services/syncService';
import { zafronix } from '../services/zafronixService';
import { restartScheduler } from '../services/scheduler';

const router = Router();

router.get('/sync/status', (_req: Request, res: Response) => {
  res.json({ data: getSyncStatus() });
});

router.post('/sync', async (_req: Request, res: Response) => {
  try {
    res.json({ message: 'Sync started' });
    await runInitialSync();
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/update-key', async (req: Request, res: Response) => {
  try {
    const { apiKey } = req.body;
    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(400).json({ error: 'apiKey is required' });
    }

    zafronix.updateApiKey(apiKey);
    const valid = await zafronix.testConnectivity();

    if (!valid) {
      return res.status(400).json({ error: 'API key appears invalid' });
    }

    setConfig('api_key_updated_at', new Date().toISOString());
    restartScheduler();

    res.json({ message: 'Zafronix API key updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
