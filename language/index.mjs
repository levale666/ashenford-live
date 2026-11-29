import english from './eng/messages.mjs';
import russian from './rus/messages.mjs';

export const DEFAULT_LANGUAGE = 'eng';
export const LEGACY_LANGUAGE = 'rus';
// Add a locale here with its message catalog, BCP 47 tag, and native language name.
export const LANGUAGES = Object.freeze({
 eng: Object.freeze({ tag: 'en', label: english['language.native-name'], messages: english }),
 rus: Object.freeze({ tag: 'ru', label: russian['language.native-name'], messages: russian }),
});

const preferenceKey = 'ashenford-language';
// Game modules also run without a browser, including consumers of the old Russian exports.
let language = LEGACY_LANGUAGE;

export const isLanguage = code => Object.hasOwn(LANGUAGES, code);
export const currentLanguage = () => language;
export const localeTag = () => LANGUAGES[language].tag;
export function setLanguage(code) {
 language = isLanguage(code) ? code : DEFAULT_LANGUAGE;
}

export function preferredLanguage() {
 try {
  const code = globalThis.localStorage.getItem(preferenceKey);
  return isLanguage(code) ? code : undefined;
 } catch {
  return undefined;
 }
}

export function rememberLanguage(code) {
 try {
  globalThis.localStorage.setItem(preferenceKey, code);
  return true;
 } catch {
  return false;
 }
}

export function languageForSave(hasSave, savedLanguage, preference = preferredLanguage()) {
 if (isLanguage(savedLanguage)) return savedLanguage;
 if (isLanguage(preference)) return preference;
 return hasSave ? LEGACY_LANGUAGE : DEFAULT_LANGUAGE;
}

export function t(key, values) {
 const message = LANGUAGES[language].messages[key] ?? english[key] ?? key;
 return values ? message.replace(/\{([\w]+)\}/g, (placeholder, name) =>
  Object.hasOwn(values, name) ? String(values[name]) : placeholder) : message;
}

export function canonicalText(key) {
 return russian[key] ?? key;
}

export function isCatalogText(value, key) {
 return typeof value === 'string' && (value === russian[key] || value === english[key]);
}

let legacyKeys;
// Historical snapshots contain localized display fields from before stable message identifiers.
export function legacyLabel(value) {
 if (!value || typeof value !== 'string') return value;
 if (!legacyKeys) {
  legacyKeys = {eng: new Map(), rus: new Map()};
  for (const key of Object.keys(english)) {
   if (english[key] === russian[key] || /[<>{}]/.test(russian[key])) continue;
   legacyKeys.eng.set(english[key], key);
   legacyKeys.rus.set(russian[key], key);
  }
 }
 const key = language === 'rus' ? legacyKeys.eng.get(value) :
  legacyKeys.rus.get(value) ?? legacyKeys.eng.get(value);
 return key ? t(key) : value;
}
