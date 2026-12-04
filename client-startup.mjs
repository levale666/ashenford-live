import{GAME_VERSION}from'./game-version.mjs';
import{t,currentLanguage}from'./language/index.mjs';
import english from'./language/eng/client-startup.mjs';
import russian from'./language/rus/client-startup.mjs';

export const CLIENT_RELOAD_PARAM='_af_reload';
const label=key=>{const translated=t(key);return translated===key?(currentLanguage()==='rus'?russian:english)[key]:translated;};
export const parseClientVersion=text=>String(text).match(/\bGAME_VERSION\s*=\s*['"]([^'"]+)['"]/)?.[1]??null;
export const clientVersionMismatch=(html,code,latest)=>!html||html!==code||Boolean(latest&&latest!==code);
export function clientReloadUrl(href,token=Date.now().toString(36)){
 const url=new URL(href);url.searchParams.set(CLIENT_RELOAD_PARAM,token);return url.href;
}

async function latestClientVersion(){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
 try{
  const url=new URL('./game-version.mjs',import.meta.url);url.searchParams.set('_af_check',Date.now().toString(36));
  const response=await fetch(url,{cache:'no-store',signal:controller.signal});
  return response.ok?parseClientVersion(await response.text()):null;
 }catch{return null;}finally{clearTimeout(timer);}
}
const htmlVersion=()=>document.querySelector('meta[name="ashenford-client-version"]')?.content??null;
function updateError(html,latest){
 const error=new Error(label('client-startup.updated-body'));
 error.code='CLIENT_VERSION_MISMATCH';error.clientVersions={html,code:GAME_VERSION,latest};return error;
}
function showNotice(error,updated,{download}={}){
 if(document.getElementById('clientStartupDialog'))return;
 const style=document.createElement('style');style.textContent=`
 #clientStartupDialog{box-sizing:border-box;width:min(640px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:#17271e;color:#f4e6c5;border:1px solid #bda25e;padding:28px;font:17px/1.55 system-ui,sans-serif}
 #clientStartupDialog::backdrop{background:#06110bd9;backdrop-filter:blur(3px)}
 #clientStartupDialog h2{font-size:28px;line-height:1.2;color:#f1d99b;margin:0 0 18px}
 #clientStartupDialog p{margin:12px 0;font-size:17px;line-height:1.55}#clientStartupDialog .client-saved{color:#c2d1b5}
 #clientStartupDialog .client-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}
 #clientStartupDialog button{font:inherit;min-height:46px;padding:10px 18px;border:1px solid #bda25e;border-radius:4px;background:#243b2b;color:#f4e6c5;cursor:pointer}
 #clientStartupDialog button.client-reload{background:#e4cc8b;color:#152218;font-weight:700}
 #clientStartupDialog button:disabled{opacity:.75;cursor:wait}#clientStartupDialog details{margin-top:22px;font-size:14px;color:#c4cbbd}
 #clientStartupDialog pre{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.45 monospace}
 `;document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='clientStartupDialog';dialog.dataset.kind=updated?'updated':'failure';
 const title=document.createElement('h2');title.id='clientStartupTitle';title.textContent=label(updated?'client-startup.updated-title':'client-startup.failed-title');
 dialog.setAttribute('aria-labelledby',title.id);
 const message=document.createElement('p');message.textContent=label(updated?'client-startup.updated-body':'client-startup.failed-body');
 const saved=document.createElement('p');saved.className='client-saved';saved.textContent=label('client-startup.saved');
 const actions=document.createElement('div');actions.className='client-actions';
 const reload=document.createElement('button');reload.type='button';reload.className='client-reload';reload.textContent=label('client-startup.reload');
 reload.onclick=()=>{reload.disabled=true;reload.textContent=label('client-startup.reloading');location.replace(clientReloadUrl(location.href));};
 const info={version:GAME_VERSION,htmlVersion:htmlVersion(),name:error?.name||'Error',message:error?.message||String(error),stack:error?.stack||'',...(error?.clientVersions&&{clientVersions:error.clientVersions})};
 const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
 summary.textContent=label('client-startup.details');pre.textContent=JSON.stringify(info,null,2);details.append(summary,pre);
 const downloadButton=document.createElement('button');downloadButton.type='button';downloadButton.textContent=label('client-startup.download');
 downloadButton.onclick=download||(()=>{const href=URL.createObjectURL(new Blob([JSON.stringify(info,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=href;link.download='ashenford-'+GAME_VERSION+'-startup-error.json';link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);});
 actions.append(reload);details.append(downloadButton);dialog.append(title,message,saved,actions,details);
 dialog.addEventListener('cancel',event=>event.preventDefault());document.body.append(dialog);dialog.showModal();reload.focus();
}

let currentClient;
export function ensureCurrentClient(){
 if(!globalThis.document?.querySelector)return Promise.resolve();
 return currentClient??=(async()=>{
  const html=htmlVersion(),latest=html===GAME_VERSION?await latestClientVersion():null;
  if(clientVersionMismatch(html,GAME_VERSION,latest)){
   const error=updateError(html,latest);showNotice(error,true);throw error;
  }
 })();
}
export async function showStartupFailure(error,options){
 if(document.getElementById('clientStartupDialog'))return;
 const updated=error?.code==='CLIENT_VERSION_MISMATCH'||clientVersionMismatch(htmlVersion(),GAME_VERSION,await latestClientVersion());
 showNotice(error,updated,options);
}
export function finishClientLoad(){
 const url=new URL(location.href);
 if(url.searchParams.has(CLIENT_RELOAD_PARAM)){url.searchParams.delete(CLIENT_RELOAD_PARAM);history.replaceState(history.state,'',url);}
}
