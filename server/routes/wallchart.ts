import { Router, Request, Response } from 'express';
import db from '../database/db';

const router = Router();
const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

router.get('/', (_req: Request, res: Response) => {
  try {
    const groups = GROUPS.map(g => {
      const standings = db.prepare(`
        SELECT * FROM standings WHERE group_name = ?
        ORDER BY position ASC, points DESC, goal_diff DESC
      `).all(g);

      const fixtures = db.prepare(`
        SELECT * FROM fixtures WHERE group_name = ? AND stage = 'group'
        ORDER BY match_date ASC
      `).all(g);

      return { group_name: g, standings, fixtures };
    });

    const knockoutStages = ['round_of_32', 'round_of_16', 'quarter', 'semi', 'final'];
    const knockout: Record<string, any[]> = {};

    for (const stage of knockoutStages) {
      knockout[stage] = db.prepare(
        'SELECT * FROM fixtures WHERE stage = ? ORDER BY match_date ASC'
      ).all(stage) as any[];
    }

    const champion = (knockout['final']?.[0] as any)?.status === 'finished'
      ? getWinner(knockout['final'][0])
      : null;

    res.json({
      data: {
        groups,
        knockout: {
          round_of_32: knockout['round_of_32'] || [],
          round_of_16: knockout['round_of_16'] || [],
          quarter_finals: knockout['quarter'] || [],
          semi_finals: knockout['semi'] || [],
          final: knockout['final']?.[0] || null,
          champion,
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

function getWinner(fixture: any): string | null {
  if (!fixture) return null;
  if (fixture.home_score > fixture.away_score) return fixture.home_team_name;
  if (fixture.away_score > fixture.home_score) return fixture.away_team_name;
  return null;
}

export default router;
