import cron from 'node-cron';
import { syncFixtures, syncStandings } from './syncService';

let fixtureJob: cron.ScheduledTask | null = null;
let standingsJob: cron.ScheduledTask | null = null;

function isTournamentActive(): boolean {
  const start = new Date(process.env.TOURNAMENT_START || '2026-06-11T19:00:00Z');
  return new Date() >= start;
}

function stopAllJobs() {
  fixtureJob?.stop();
  standingsJob?.stop();
  fixtureJob = null;
  standingsJob = null;
}

function startPreTournamentSchedule() {
  console.log('[Scheduler] Pre-tournament mode: fixtures every 6h, standings daily');

  fixtureJob = cron.schedule('0 */6 * * *', async () => {
    console.log('[Scheduler] Syncing fixtures (pre-tournament)');
    await syncFixtures();
  });

  standingsJob = cron.schedule('0 8 * * *', async () => {
    console.log('[Scheduler] Syncing standings (pre-tournament)');
    await syncStandings();
  });
}

function startTournamentSchedule() {
  console.log('[Scheduler] Tournament mode: fixtures every 30m, standings every 15m');

  fixtureJob = cron.schedule('*/30 * * * *', async () => {
    await syncFixtures();
  });

  standingsJob = cron.schedule('*/15 * * * *', async () => {
    await syncStandings();
  });
}

export function initScheduler() {
  stopAllJobs();

  if (isTournamentActive()) {
    startTournamentSchedule();
  } else {
    startPreTournamentSchedule();
  }

  // Re-check every hour in case tournament started
  cron.schedule('0 */1 * * *', () => {
    if (isTournamentActive() && !fixtureJob) {
      stopAllJobs();
      startTournamentSchedule();
    }
  });
}

export function restartScheduler() {
  stopAllJobs();
  initScheduler();
}
