import { GAME_VERSION } from './game-version.mjs';
import { t as localize } from './language/index.mjs';
import { escapeHtml } from './ui-presentation.mjs';

export function bindSettingsTabs(group) {
 const tabs = [...group.querySelectorAll('button[aria-controls]')].map(button => ({
  button,
  panel: group.ownerDocument.getElementById(button.getAttribute('aria-controls')),
 }));
 function select(panelId) {
  for (const { button, panel } of tabs) {
   const active = panel.id === panelId;
   button.setAttribute('aria-pressed', String(active));
   panel.hidden = !active;
  }
 }
 for (const { button, panel } of tabs) button.onclick = () => select(panel.id);
 return select;
}

export function mountAbout(panel) {
 const label = key => escapeHtml(localize(key));
 panel.innerHTML = `
  <dl class="about-details">
   <div><dt>${label('about.version')}</dt><dd>${GAME_VERSION}</dd></div>
   <div><dt>${label('about.author')}</dt><dd>LevAle</dd></div>
  </dl>
  <p>${label('about.credits')}</p>
  <p class="about-community"><a class="about-discord" href="https://discord.gg/SyhdgYq3vD" target="_blank" rel="noopener noreferrer">Discord</a></p>
  <dl class="about-details about-contacts">
   <div><dt>${label('about.email')}</dt><dd><a href="mailto:levale666@gmail.com">levale666@gmail.com</a></dd></div>
   <div><dt>Telegram</dt><dd><a href="https://t.me/levale666" target="_blank" rel="noopener noreferrer">@levale666</a></dd></div>
   <div><dt>YouTube</dt><dd><a href="https://www.youtube.com/channel/UC0YZsgiiNAKIQI4avT5O_IQ" target="_blank" rel="noopener noreferrer">${label('about.youtube-channel')}</a></dd></div>
  </dl>`;
}
