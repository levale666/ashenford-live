import { createWorldStorage, WORLD_KEY } from './world-storage.mjs';
import { bootLocalizedSession } from './language/browser.mjs';
import { t } from './language/index.mjs';

const storage = createWorldStorage();
const status = document.getElementById('loadMessage');
bootLocalizedSession({
 key: WORLD_KEY,
 showLanguagePrompt: false,
 async load() {
  const world = await storage.load();
  if (world) return { world };
  const old = JSON.parse(localStorage.getItem('ashenford-expedition-v2'));
  return old?.version === 2 ? { old } : null;
 },
 savedLanguage: save => save?.world?.language,
 waiting: () => { status.textContent = t('app.the-world-is-open-in-another'); },
 async activate(session) {
  const { startWorldSession } = await import('./app.mjs');
  if (session.departed()) return false;
  return startWorldSession(storage, session);
 },
}).catch(error => {
 console.error(error);
 status.textContent = t('language.startup-failed', { message: error.message });
});
