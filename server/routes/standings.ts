import { Router, Request, Response } from 'express';
import db from '../database/db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  try {
    const standings = db.prepare(`
      SELECT * FROM standings ORDER BY group_name ASC, position ASC, points DESC, goal_diff DESC
    `).all();

    const grouped = standings.reduce((acc: Record<string, any[]>, row: any) => {
      if (!acc[row.group_name]) acc[row.group_name] = [];
      acc[row.group_name].push(row);
      return acc;
    }, {});

    res.json({ data: grouped });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:group', (req: Request, res: Response) => {
  try {
    const group = req.params.group.toUpperCase();
    const standings = db.prepare(`
      SELECT * FROM standings WHERE group_name = ?
      ORDER BY position ASC, points DESC, goal_diff DESC
    `).all(group);

    res.json({ data: standings, group });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
