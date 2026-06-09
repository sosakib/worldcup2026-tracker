import { Router, Request, Response } from 'express';
import db from '../database/db';

const router = Router();

router.get('/goalscorers', (_req: Request, res: Response) => {
  try {
    const players = db.prepare(
      'SELECT * FROM player_stats WHERE goals > 0 ORDER BY goals DESC, assists DESC LIMIT 20'
    ).all();
    res.json({ data: players });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/cards', (_req: Request, res: Response) => {
  try {
    const players = db.prepare(`
      SELECT * FROM player_stats
      WHERE yellow_cards > 0 OR red_cards > 0
      ORDER BY red_cards DESC, yellow_cards DESC LIMIT 20
    `).all();
    res.json({ data: players });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
