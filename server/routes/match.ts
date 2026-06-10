import { Router, Request, Response } from 'express';
import db from '../database/db';

const router = Router();

router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const fixture = db.prepare(`SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (ORDER BY match_date ASC, id ASC) AS match_number
      FROM fixtures
    ) WHERE id = ?`).get(id);
    if (!fixture) return res.status(404).json({ error: 'Match not found' });

    const events = db.prepare(
      'SELECT * FROM match_events WHERE match_id = ? ORDER BY minute ASC'
    ).all(id);

    const live = db.prepare(
      'SELECT * FROM live_scores WHERE match_id = ? ORDER BY updated_at DESC LIMIT 1'
    ).get(id) as any;

    if (live?.events) {
      try { live.events = JSON.parse(live.events); } catch {}
    }

    res.json({ data: { fixture, events, live } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
