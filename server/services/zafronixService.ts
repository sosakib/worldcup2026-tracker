import axios, { AxiosInstance } from 'axios';
import db from '../database/db';

const BASE_URL = process.env.ZAFRONIX_BASE_URL || 'https://api.zafronix.com/fifa/worldcup/v1';
const MAX_RETRIES = 3;
const RATE_LIMIT_MS = 1500;

let lastRequestTime = 0;
let currentApiKey: string = process.env.ZAFRONIX_API_KEY || '';

class ZafronixService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({ baseURL: BASE_URL, timeout: 20000 });
  }

  updateApiKey(key: string) {
    currentApiKey = key;
  }

  getApiKey(): string {
    return currentApiKey;
  }

  private async rateLimit() {
    const now = Date.now();
    const elapsed = now - lastRequestTime;
    if (elapsed < RATE_LIMIT_MS) {
      await new Promise(r => setTimeout(r, RATE_LIMIT_MS - elapsed));
    }
    lastRequestTime = Date.now();
  }

  private async request<T>(endpoint: string): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        await this.rateLimit();
        const response = await this.client.get<T>(endpoint, {
          headers: { 'X-API-Key': currentApiKey },
        });
        return response.data;
      } catch (err: any) {
        lastError = err;
        const status = err.response?.status;

        // 429 = rate limit, 5xx = server error — retry with backoff
        const isRetryable = status === 429 || !err.response || status >= 500;
        if (!isRetryable) break;

        const backoff = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
        console.warn(`[Zafronix] Attempt ${attempt} failed (${status || 'network'}), backoff ${backoff}ms`);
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
      ).run(`zafronix:${endpoint}`, message);
    } catch {}
  }

  /**
   * Verify connectivity — uses 1986 which always has data.
   */
  async testConnectivity(): Promise<boolean> {
    try {
      await this.rateLimit();
      const res = await this.client.get('/tournaments/1986', {
        headers: { 'X-API-Key': currentApiKey },
      });
      return res.status === 200 && !!res.data?.tournament;
    } catch (err: any) {
      return err.response?.status !== 401 && err.response?.status !== 403;
    }
  }

  /**
   * Get full tournament object (teams, standings, metadata).
   * For 2026 this returns teams array with groupStage standings.
   */
  async getTournament(year: number): Promise<any> {
    return this.request(`/tournaments/${year}`);
  }

  /**
   * List all tournaments.
   */
  async listTournaments(): Promise<any> {
    return this.request('/tournaments');
  }
}

export const zafronix = new ZafronixService();
