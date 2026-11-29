import {
 currentLanguage, languageForSave, LANGUAGES, DEFAULT_LANGUAGE, LEGACY_LANGUAGE,
 preferredLanguage, rememberLanguage,
 setLanguage, isLanguage, localeTag, t,
} from './index.mjs';
import { GAME_VERSION } from '../game-version.mjs';

const translatedNodes = new WeakMap();
const attributes = ['title', 'placeholder', 'aria-label', 'aria-description', 'alt'];

function translateDocument() {
 document.documentElement.lang = localeTag();
 for (const node of document.querySelectorAll('[data-game-version]')) node.textContent = GAME_VERSION;
 for (const node of document.querySelectorAll('[data-i18n]')) {
  node.textContent = t(node.dataset.i18n);
 }
 for (const attr of attributes) {
  for (const node of document.querySelectorAll(`[data-i18n-${attr}]`)) {
   node.setAttribute(attr, t(node.getAttribute(`data-i18n-${attr}`)));
  }
 }
 const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
 const comments = [];
 while (walker.nextNode()) comments.push(walker.currentNode);
 for (const marker of comments) {
  if (!marker.data.startsWith('i18n:')) continue;
  let text = translatedNodes.get(marker);
  if (!text) {
   text = document.createTextNode('');
   marker.after(text);
   translatedNodes.set(marker, text);
  }
  text.data = t(marker.data.slice(5));
 }
}

function chooseStartupLanguage(signal) {
 const dialog = document.createElement('dialog');
 dialog.id = 'startupLanguageDialog';
 dialog.className = 'startup-language';
 dialog.setAttribute('aria-labelledby', 'startupLanguageTitle');
 const title = document.createElement('h2');
 title.id = 'startupLanguageTitle';
 for (const code of [DEFAULT_LANGUAGE, LEGACY_LANGUAGE]) {
  const pack = LANGUAGES[code], heading = document.createElement('span');
  heading.lang = pack.tag;
  heading.textContent = pack.messages['language.choose'];
  title.append(heading);
 }
 const choices = document.createElement('div');
 choices.className = 'startup-language-choices';
 dialog.append(title, choices);
 return new Promise(resolve => {
  const abort = () => finish(undefined);
  function finish(code) {
   signal.removeEventListener('abort', abort);
   dialog.remove();
   resolve(code);
  }
  signal.addEventListener('abort', abort, { once: true });
  dialog.addEventListener('cancel', event => event.preventDefault());
  for (const [code, pack] of Object.entries(LANGUAGES)) {
   const button = document.createElement('button');
   button.type = 'button';
   button.lang = pack.tag;
   button.dataset.language = code;
   button.textContent = pack.label;
   button.autofocus = code === DEFAULT_LANGUAGE;
   button.onclick = () => finish(code);
   choices.append(button);
  }
  document.body.append(dialog);
  dialog.showModal();
 });
}

// Read the save once under its existing tab lock, before importing modules that build catalogs.
export async function bootLocalizedSession({ key, load, savedLanguage, waiting, activate, showLanguagePrompt = true }) {
 const departure = new AbortController();
 let leave, onPageHide;
 const closed = new Promise(resolve => { leave = resolve; });
 window.addEventListener('pagehide', () => {
  departure.abort();
  try {
   Promise.resolve(onPageHide?.()).then(leave, leave);
  } catch (error) {
   console.error(error);
   leave();
  }
 }, { once: true });
 const launch = async ownsLock => {
  let saved, error;
  try { saved = await load(); } catch (failure) { error = failure; }
  if (departure.signal.aborted) return false;
  let preference = preferredLanguage();
  if (showLanguagePrompt && !saved && !error && !preference) {
   preference = await chooseStartupLanguage(departure.signal);
   if (departure.signal.aborted) return false;
   rememberLanguage(preference);
  }
  setLanguage(languageForSave(Boolean(saved), savedLanguage(saved), preference));
  translateDocument();
  return activate({
   saved, error, ownsLock,
   departed: () => departure.signal.aborted,
   onDeparture(callback) { onPageHide = callback; },
  });
 };
 if (!navigator.locks?.request) {
  await launch(false);
  return;
 }
 const own = async lock => {
  if (!lock) return false;
  if ((await launch(true)) !== false) await closed;
  return true;
 };
 if (await navigator.locks.request(key, { ifAvailable: true }, own) || departure.signal.aborted) return;
 setLanguage(languageForSave(false));
 translateDocument();
 waiting();
 await navigator.locks.request(key, { signal: departure.signal }, own).catch(error => {
  if (error.name !== 'AbortError') throw error;
 });
}

export function mountLanguageSettings(form, save, beforeReload) {
 const select = form.querySelector('select');
 const button = form.querySelector('button[type="submit"]');
 const status = form.querySelector('[role="status"]');
 for (const [code, pack] of Object.entries(LANGUAGES)) select.add(new Option(pack.label, code));
 select.value = currentLanguage();
 const sync = () => { button.disabled = select.disabled || select.value === currentLanguage(); };
 select.onchange = () => { status.textContent = ''; sync(); };
 sync();
 form.onsubmit = async event => {
  event.preventDefault();
  const code = select.value;
  if (select.disabled || !isLanguage(code) || code === currentLanguage()) return;
  select.disabled = true;
  status.textContent = t('language.saving');
  sync();
  try {
   const saved = await save(code);
   // A saved locale can be restored even when preference storage is unavailable.
   if (saved === false || (!rememberLanguage(code) && saved !== true)) throw Error(t('language.save-failed'));
   beforeReload?.();
   location.reload();
  } catch (error) {
   status.textContent = error.message || t('language.save-failed');
   select.disabled = false;
   sync();
  }
 };
}
