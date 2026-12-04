import { createTournamentStorage, TOURNAMENT_SAVE_KEY } from './tournament-storage.mjs';
import { bootLocalizedSession } from './language/browser.mjs';
import { t } from './language/index.mjs';
import { ensureCurrentClient, showStartupFailure } from './client-startup.mjs';

const storage = createTournamentStorage();
const status = document.getElementById('simLoading');
bootLocalizedSession({
 key: TOURNAMENT_SAVE_KEY,
 load: () => storage.load(),
 savedLanguage: save => save?.ui?.language,
 waiting: () => { status.textContent = t('tournament-sim-app.the-tournament-is-open-in-another'); },
 async activate(session) {
  await ensureCurrentClient();
  const { startTournamentSession } = await import('./tournament-sim-app.mjs');
  if (session.departed()) return false;
  return startTournamentSession(storage, session);
 },
}).catch(error => {
 console.error(error);
 void showStartupFailure(error);
});
