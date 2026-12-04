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
  group.closest('dialog')?.classList.toggle('settings-about',tabs.some(({panel})=>panel.id===panelId&&panel.classList.contains('about-pane')));
 }
 for (const { button, panel } of tabs) button.onclick = () => select(panel.id);
 return select;
}

export function aboutMarkup() {
 const label = key => escapeHtml(localize(key));
 const contacts=[
  {name:'Discord',address:'discord.gg/SyhdgYq3vD',value:'https://discord.gg/SyhdgYq3vD',href:'https://discord.gg/SyhdgYq3vD'},
  {name:localize('about.email'),address:'levale666@gmail.com',value:'levale666@gmail.com',href:'mailto:levale666@gmail.com'},
  {name:'Telegram',address:'@levale666',value:'https://t.me/levale666',href:'https://t.me/levale666'},
  {name:'YouTube',address:localize('about.youtube-channel'),value:'https://www.youtube.com/channel/UC0YZsgiiNAKIQI4avT5O_IQ',href:'https://www.youtube.com/channel/UC0YZsgiiNAKIQI4avT5O_IQ'},
 ];
 return `
  <header class="about-heading"><strong>ASHENFORD</strong><span>${label('about.version')} ${GAME_VERSION}</span></header>
  <dl class="about-details">
   <div><dt>${label('about.author')}</dt><dd>LevAle</dd></div>
  </dl>
  <p class="about-credits">${label('about.credits')}</p>
  <h3>${label('interface.about.contacts')}</h3>
  <p class="about-copy-hint">${label('interface.about.copy-hint')}</p>
  <div class="about-contacts">${contacts.map(contact=>`
   <div class="about-contact">
    <strong class="about-contact-name">${escapeHtml(contact.name)}</strong>
    <button type="button" class="about-copy" data-copy-address="${escapeHtml(contact.value)}" title="${label('interface.about.copy')}"><span>${escapeHtml(contact.address)}</span><span aria-hidden="true">⧉</span></button>
    <a class="about-open" href="${escapeHtml(contact.href)}" target="_blank" rel="noopener noreferrer"><span>${label('interface.about.open')}</span> <span aria-hidden="true">↗</span></a>
   </div>`).join('')}
  </div><p class="about-copy-status" role="status" aria-live="polite"></p>`;
}

async function copyAddress(value,document){
 try{
  if(!globalThis.navigator?.clipboard?.writeText)throw Error('clipboard');
  await globalThis.navigator.clipboard.writeText(value);
 }catch(error){
  const active=document.activeElement,field=document.createElement('textarea');
  field.value=value;field.setAttribute('readonly','');field.style.cssText='position:fixed;left:-9999px;top:0';
  document.body.append(field);field.select();
  let copied=false;
  try{copied=document.execCommand('copy');}finally{field.remove();active?.focus({preventScroll:true});}
  if(!copied)throw error;
 }
}

export function mountAbout(panel) {
 panel.classList.add('about-pane');panel.innerHTML=aboutMarkup();
 panel.addEventListener('click',async event=>{
  const button=event.target.closest('[data-copy-address]');if(!button||!panel.contains(button))return;
  const status=panel.querySelector('.about-copy-status');
  try{
   await copyAddress(button.dataset.copyAddress,panel.ownerDocument);
   status.textContent=localize('interface.about.copied',{value:button.dataset.copyAddress});
  }catch(error){status.textContent=localize('interface.about.copy-failed');}
 });
}
