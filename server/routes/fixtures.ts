import { Router, Request, Response } from 'express';
import db from '../database/db';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  try {
    const { group, team_id, date, stage } = req.query;
    // Window function assigns global chronological match numbers (1..104)
    // before filtering, so "Match #N" stays stable under any filter.
    let query = `SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (ORDER BY match_date ASC, id ASC) AS match_number
      FROM fixtures
    ) WHERE 1=1`;
    const params: any[] = [];

    if (group) {
      query += ' AND group_name = ?';
      params.push(String(group).toUpperCase());
    }
    if (team_id) {
      query += ' AND (home_team_id = ? OR away_team_id = ?)';
      params.push(Number(team_id), Number(team_id));
    }
    if (date) {
      query += ' AND DATE(match_date) = ?';
      params.push(String(date));
    }
    if (stage) {
      query += ' AND stage = ?';
      params.push(String(stage));
    }

    query += ' ORDER BY match_date ASC';

    const fixtures = db.prepare(query).all(...params);
    res.json({ data: fixtures, count: fixtures.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
