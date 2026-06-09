import { Router, Request, Response } from 'express';
import db from '../database/db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  try {
    const teams = db.prepare('SELECT * FROM teams ORDER BY name ASC').all();
    res.json({ data: teams });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', (req: Request, res: Response) => {
  try {
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(Number(req.params.id));
    if (!team) return res.status(404).json({ error: 'Team not found' });
    res.json({ data: team });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id/fixtures', (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const fixtures = db.prepare(`
      SELECT * FROM fixtures
      WHERE home_team_id = ? OR away_team_id = ?
      ORDER BY match_date ASC
    `).all(id, id);
    res.json({ data: fixtures });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
