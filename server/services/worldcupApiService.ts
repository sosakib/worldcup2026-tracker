import axios, { AxiosInstance } from 'axios';
import db from '../database/db';

const BASE_URL = 'https://api.worldcupapi.com';
const MAX_RETRIES = 3;
const RATE_LIMIT_MS = 3000; // 20 req/min — safe for burst initial sync

let lastRequestTime = 0;
let currentApiKey: string = process.env.WORLDCUP_API_KEY || '';

class WorldCupApiService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({ baseURL: BASE_URL, timeout: 15000 });
  }

  updateApiKey(key: string) {
    currentApiKey = key;
  }

  private async rateLimit() {
    const now = Date.now();
    const elapsed = now - lastRequestTime;
    if (elapsed < RATE_LIMIT_MS) {
      await new Promise(r => setTimeout(r, RATE_LIMIT_MS - elapsed));
    }
    lastRequestTime = Date.now();
  }

  private async request<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        await this.rateLimit();
        const response = await this.client.get<T>(endpoint, {
          params: { key: currentApiKey, ...params },
        });
        return response.data;
      } catch (err: any) {
        lastError = err;
        const isRetryable = !err.response || err.response.status >= 500;
        if (!isRetryable) break;

        const backoff = Math.pow(2, attempt) * 1000;
        console.warn(`[API] Attempt ${attempt} failed for ${endpoint}, retrying in ${backoff}ms`);
        await new Promise(r => setTimeout(r, backoff));
      }
    }

    this.logError(endpoint, lastError?.message || 'Unknown error');
    throw lastError;
  }

  private logError(endpoint: string, message: string) {
    try {
      db.prepare(
        `INSERT INTO sync_log (sync_type, status, error_message) VALUES (?, 'error', ?)`
      ).run(endpoint, message);
    } catch {}
  }

  async isApiKeyValid(): Promise<boolean> {
    try {
      await this.rateLimit();
      await this.client.get('/fixtures', { params: { key: currentApiKey } });
      return true;
    } catch (err: any) {
      return err.response?.status !== 401 && err.response?.status !== 403;
    }
  }

  async getLiveScores(): Promise<any> {
    return this.request('/livescores');
  }

  async getAllFixtures(): Promise<any> {
    return this.request('/fixtures');
  }

  async getFixturesByGroup(group: string): Promise<any> {
    return this.request('/fixtures', { group });
  }

  async getFixturesByTeam(teamId: string): Promise<any> {
    return this.request('/fixtures', { team_id: teamId });
  }

  async getFixturesByDate(date: string): Promise<any> {
    return this.request('/fixtures', { date });
  }

  async getLiveStandings(group: string): Promise<any> {
    return this.request('/livestandings', { group });
  }

  async getStandings(group: string, withForm = false): Promise<any> {
    const params: Record<string, string> = { group };
    if (withForm) params.form = '1';
    return this.request('/standings', params);
  }

  async getCommentary(matchId: string): Promise<any> {
    return this.request('/commentary', { match_id: matchId });
  }

  async getMatchEvents(matchId: string): Promise<any> {
    return this.request('/events', { match_id: matchId });
  }

  async getMatchStatistics(matchId: string): Promise<any> {
    return this.request('/statistics', { match_id: matchId });
  }

  async getLineups(matchId: string): Promise<any> {
    return this.request('/lineups', { match_id: matchId });
  }

  async getSquads(teamId: string): Promise<any> {
    return this.request('/squads', { team_id: teamId });
  }

  async getTeamHistory(teamId: string): Promise<any> {
    return this.request('/history', { team_id: teamId });
  }

  async getHead2Head(team1Id: string, team2Id: string): Promise<any> {
    return this.request('/head2head', { team1_id: team1Id, team2_id: team2Id });
  }

  async getGoalscorers(): Promise<any> {
    return this.request('/goalscorers');
  }

  async getCards(): Promise<any> {
    return this.request('/cards');
  }
}

export const worldCupApi = new WorldCupApiService();
