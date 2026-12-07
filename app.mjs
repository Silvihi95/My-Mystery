import {request,subscribe,refreshInterval} from './api.mjs';
import {activate,audioSettings,chime,narrate} from './audio.mjs';
import {home,guideView,lobby,game,createDialog,joinDialog,settingsDialog,inviteDialog,evidenceDialog,dialogFrame,duration} from './views.mjs';
import qrcode from './assets/qrcode.mjs';

const root=document.querySelector('#app');
const modal=document.querySelector('#modal');
const toast=document.querySelector('#toast');
const readJSON=key=>{try {return JSON.parse(localStorage.getItem(key));} catch {return null;}};
let session=readJSON('mm-room');
let settings={enabled:false,level:.58,narration:false,reduced:false,...readJSON('mm-settings')};
let filters={};
let watchDelay;
let state=null,section='chapter',page='home',offset=0,offline=false,dialogType='',inviteKey='',evidenceId='',zoom=1,installPrompt;
let lastFocus,toastTimer,unsubscribe,trackedCode,revisionInFlight=false,locked=false,pendingWatch=false,viewEpoch=0,expiredTimer='';
document.documentElement.classList.toggle('reduce-motion',settings.reduced);

function complain(message) {
  toast.textContent=message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),4500);
}
function connectStatus(lost) {
  offline=lost;
  const banner=document.querySelector('#offline');
  if(banner) banner.hidden=!lost;
  if(lost&&state?.phase===-1) complain('Verbindung unterbrochen. Der Raum bleibt gespeichert.');
}
function openDialog(kind,markup) {
  if(!modal.open) lastFocus=document.activeElement;
  modal.className='';
  dialogType=kind;
  modal.innerHTML=markup;
  if(!modal.open) modal.showModal();
}
modal.addEventListener('close',()=>{
  dialogType='';
  evidenceId='';
  if(lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
});
modal.addEventListener('click',event=>{if(event.target===modal) modal.close();});
function localLink(parameters) {
  const url=new URL('./',window.location.href);
  url.hash=new URLSearchParams(parameters).toString();
  return url.href;
}
async function share(url,title) {
  if(navigator.share) {
    try {await navigator.share({title,url});return;} catch (err) {if(err.name==='AbortError') return;}
  }
  try {await navigator.clipboard.writeText(url);complain('Link kopiert.');}
  catch {
    openDialog('share',dialogFrame('Link teilen','Markiere und kopiere den Link.','<label class="field"><span>Einladungslink</span><input id="share-url" readonly></label>'));
    const input=modal.querySelector('#share-url');
    input.value=url;input.select();
  }
}
function renderQR() {
  const canvas=document.querySelector('#qr');
  if(!canvas) return;
  const code=qrcode(0,'M');
  code.addData(localLink({room:state.code}));
  code.make();
  const context=canvas.getContext('2d');
  const count=code.getModuleCount();
  const scale=Math.floor(canvas.width/(count+6));
  const pad=Math.floor((canvas.width-count*scale)/2);
  context.fillStyle='#f8eee0';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle='#171416';
  for(let row=0;row<count;row++) for(let col=0;col<count;col++) {
    if(code.isDark(row,col)) context.fillRect(pad+col*scale,pad+row*scale,scale,scale);
  }
}
function fields(form) {return Array.from(form.elements).filter(input=>input.name&&!['submit','button'].includes(input.type));}
function draft() {
  const form=root.querySelector('form[data-form]');
  if(!form) return null;
  const active=document.activeElement;
  return {type:form.dataset.form,list:fields(form).map(input=>({name:input.name,type:input.type,value:input.value,checked:input.checked,focus:input===active,
    start:input.selectionStart,end:input.selectionEnd})),error:form.querySelector('.form-error')?.textContent};
}
function restoreDraft(snapshot) {
  const form=root.querySelector('form[data-form]');
  if(!snapshot||form?.dataset.form!==snapshot.type) return;
  const pending=fields(form);
  for(const previous of snapshot.list) {
    const index=pending.findIndex(input=>input.name===previous.name&&input.type===previous.type&&(input.type!=='checkbox'||input.value===previous.value));
    if(index<0) continue;
    const input=pending.splice(index,1)[0];
    if(input.type==='checkbox') input.checked=previous.checked;
    else if(input.tagName!=='SELECT'||Array.from(input.options).some(o=>o.value===previous.value)) input.value=previous.value;
    if(previous.focus) {
      input.focus({preventScroll:true});
      if(previous.start!=null) input.setSelectionRange(previous.start,previous.end);
    }
  }
  if(snapshot.error) form.querySelector('.form-error').textContent=snapshot.error;
}
function render(preserve=false) {
  const formValues=preserve?draft():null;
  root.innerHTML=state?(state.phase<0?lobby(state):game(state,section,offline)):page==='guide'?guideView():home(session,filters);
  restoreDraft(formValues);
  renderQR();timer();
}
function timer() {
  if(!state||state.phase>=6) return;
  if(state.phase<0) {
    const button=root.querySelector('[data-action=start]');
    const allReady=state.players.length===state.size&&state.players.every(p=>p.ready);
    if(button) button.disabled=!allReady||!!state.eventAt&&Date.now()+offset<state.eventAt;
    return;
  }
  const now=Date.now()+offset;
  const paused=state.timers.remaining!=null;
  const remaining=Math.max(0,Math.ceil((paused?state.timers.remaining:state.timers.deadline-now)/1000));
  const time=document.querySelector('#timer');
  const phase=document.querySelector('#phase-status');
  if(!time||!phase) return;
  if(remaining===0&&!paused&&state.timers.auto) {
    const key=state.code+':'+state.timers.deadline;
    if(expiredTimer!==key) {
      expiredTimer=key;
      queueMicrotask(()=>refresh(true));
    }
  }
  const displayed=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
  if(time.textContent!==displayed) time.textContent=displayed;
  const status=paused?'Pausiert':state.phase===5?state.voteCount+' / '+state.size+' Stimmen':remaining?'Synchronisiert':'Zeit abgelaufen';
  if(phase.textContent!==status) phase.textContent=status;
  const finish=root.querySelector('[data-finish]');
  if(finish) finish.disabled=paused||remaining>0&&state.voteCount<state.size;
}
let audioPhase=-2;
function syncAudio(next,previous) {
  if(next.phase<0||(!settings.enabled&&!settings.narration)) return;
  const advanced=audioPhase!==next.phase;
  const newEvidence=next.evidence?.length>(previous?.evidence?.length||0);
  audioPhase=next.phase;
  if(settings.enabled&&(advanced||newEvidence)) chime(settings.level,next.phase===6);
  if(settings.narration&&advanced) narrate(words(next),settings.level);
}
const words=next=>next.finale?next.finale.story.join(' '):[next.chapter?.title,next.chapter?.text,next.chapter?.prompt].filter(Boolean).join('. ');
function apply(data,sentAt=Date.now(),preserve=true) {
  connectStatus(false);
  if(data.unchanged) {
    offset=data.now-(Date.now()+sentAt)/2;
    timer();
    return;
  }
  if(!data.state) return;
  const next=data.state, previous=state;
  offset=next.now-(Date.now()+sentAt)/2;
  if(previous?.code===next.code&&previous?.screen===next.screen&&next.rev<previous.rev) return;
  const newChapter=previous&&previous.phase!==next.phase;
  if(!previous||newChapter) {
    if(modal.open) modal.close();
    section=next.phase===5?'vote':'chapter';
  }
  const peers=next.players.filter(p=>p.online).map(p=>p.uid).sort().join(',');
  const previousPeers=previous?.players.filter(p=>p.online).map(p=>p.uid).sort().join(',');
  const unchanged=previous?.code===next.code&&previous.rev===next.rev&&next.screen===previous.screen&&peers===previousPeers;
  state=next;
  session={code:state.code,screen:state.screen};
  localStorage.setItem('mm-room',JSON.stringify(session));
  if(!unchanged) {
    render(preserve);
    if(newChapter) root.querySelector('.chapter-banner')?.classList.add('chapter-transition');
  }
  syncAudio(next,previous);
  if(trackedCode!==next.code) {
    unsubscribe?.();
    trackedCode=next.code;
    subscribe(next.code,snapshot=>{
      if(snapshot.val()>state?.rev) {
        clearTimeout(watchDelay);
        watchDelay=setTimeout(()=>refresh(),180);
      }
    }).then(stop=>{if(trackedCode===next.code) unsubscribe=stop;else stop();}).catch(()=>{});
  }
}
async function refresh(force=false) {
  if(!state||revisionInFlight||locked) {if(locked) pendingWatch=true;return;}
  const {code,rev,screen,players}=state;
  const online=players.filter(p=>p.online).map(p=>p.uid).sort().join(',');
  const epoch=viewEpoch;
  revisionInFlight=true;
  const at=Date.now();
  try {
    const result=await request({action:'state',code,screen,rev:force?null:rev,online});
    if(epoch===viewEpoch&&state?.screen===screen) apply(result,at);
  } catch(error) {
    if(epoch!==viewEpoch) return;
    if(error.status===404||error.status===403) {
      leave(true);complain(error.message);
    } else connectStatus(true);
  } finally {revisionInFlight=false;}
}
async function send(action,body={}) {
  if(locked) throw new Error('Die letzte Aktion wird noch gespeichert.');
  locked=true;
  const at=Date.now(), epoch=viewEpoch;
  try {
    const result=await request({code:state?.code,screen:state?.screen,action,...body});
    if(epoch===viewEpoch) apply(result,at,false);
    return result;
  } finally {
    locked=false;
    if(pendingWatch) {pendingWatch=false;refresh();}
  }
}
function leave(clear=false) {
  viewEpoch++;
  unsubscribe?.();unsubscribe=null;trackedCode=null;
  state=null;section='chapter';page='home';offline=false;audioPhase=-2;
  if(clear) {localStorage.removeItem('mm-room');session=null;}
  if(modal.open) modal.close();
  if(location.hash) history.replaceState(null,'',location.pathname+location.search);
  render();window.scrollTo(0,0);
}
function closeAny() {if(modal.open) modal.close();}
async function enterLink() {
  const params=new URLSearchParams(location.hash.slice(1));
  const code=params.get('room');
  if(!code) return;
  if(params.get('screen')) {
    try {await send('view',{code,key:params.get('screen'),screen:true});}
    catch(error) {complain(error.message);}
  } else if(params.get('invite')) {
    inviteKey=params.get('invite');
    try {
      const result=await request({action:'invitePreview',code,key:inviteKey});
      openDialog('join',joinDialog(code,result.invitation));
    } catch(error) {
      inviteKey='';complain(error.message);openDialog('join',joinDialog(code));
    }
  } else {
    inviteKey='';
    openDialog('join',joinDialog(code));
  }
  history.replaceState(null,'',location.pathname+location.search);
}
async function clickAction(action,element) {
  const data=element.dataset;
  switch(action) {
    case 'home': case 'leave': leave();return;
    case 'guide': leave();page='guide';render();window.scrollTo(0,0);return;
    case 'create': openDialog('create',createDialog(data.case,data.mode||filters.mode||(Number(filters.players)>=8?'dinner':'investigation'),{size:Number(filters.players)}));return;
    case 'reset-filters': filters={};render();root.querySelector('[data-filter]')?.focus({preventScroll:true});return;
    case 'switch-mode': {
      const form=modal.querySelector('form'), current=new FormData(form);
      openDialog('create',createDialog(current.get('caseId'),data.mode,{name:current.get('name'),size:Number(current.get('size'))}));
      modal.querySelector('[aria-pressed=true]').focus();return;
    }
    case 'join': inviteKey='';openDialog('join',joinDialog());return;
    case 'settings': openDialog('settings',settingsDialog(settings));return;
    case 'close': closeAny();return;
    case 'section':
      section=data.section;render();
      root.querySelector('[aria-current=page][data-section]')?.focus({preventScroll:true});return;
    case 'resume-room':
      try {await send('state',{...session});}
      catch(error) {if([403,404].includes(error.status)) leave(true);throw error;}
      return;
    case 'share-room': return share(localLink({room:state.code}),'My-Mystery · Raum '+state.code);
    case 'share-screen': return share(localLink({room:state.code,screen:state.manage.screenKey}),'My-Mystery · Spielbildschirm');
    case 'share-invite': return share(localLink({room:state.code,invite:data.key}),'Einladung · '+state.title);
    case 'invite-dialog': openDialog('invite',inviteDialog(state));return;
    case 'revokeInvite': await send('revokeInvite',{key:data.key});openDialog('invite',inviteDialog(state));return;
    case 'ready': await send('ready',{value:!state.players.find(p=>p.uid===state.uid)?.ready});return;
    case 'remove': await send('remove',{target:data.target});return;
    case 'toggle-screen': section='chapter';await send('state',{screen:!state.screen});return;
    case 'delete-dialog': openDialog('delete',dialogFrame('Spielraum löschen','Der Spielstand und die Inhalte dieses Raums werden dauerhaft gelöscht.',
      '<div class="row"><button class="btn danger" data-action="delete">Raum endgültig löschen</button><button class="btn ghost" data-action="close">Abbrechen</button></div>'));return;
    case 'delete': await send('delete');leave(true);complain('Spielraum gelöscht.');return;
    case 'fullscreen':
      if(document.fullscreenElement) await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else complain('Vollbild steht in diesem Browser nicht zur Verfügung.');
      return;
    case 'start': await send('start');window.scrollTo(0,0);return;
    case 'next': case 'pause': case 'resume': case 'finish': case 'phaseReady':
      await send(action,{phase:state.phase});return;
    case 'extend': await send('extend',{phase:state.phase,minutes:5});return;
    case 'ask': await send('ask',{suspect:data.suspect,question:data.question});return;
    case 'unlink': await send('link',{from:data.from,to:data.to,remove:true});return;
    case 'mission': await send('mission',{id:data.id,value:element.checked});return;
    case 'evidence':
      evidenceId=data.id;zoom=1;openDialog('evidence',evidenceDialog(state,evidenceId));return;
    case 'zoom-in': case 'zoom-out':
      zoom=Math.min(2,Math.max(.8,zoom+(action==='zoom-in'?.2:-.2)));
      modal.querySelector('#evidence-doc').style.setProperty('--doc-scale',zoom);return;
    case 'evidence-full': modal.classList.toggle('full');return;
    case 'pin': case 'publish': {
      const id=evidenceId;
      await send(action,{id:data.id,value:!state.pinned.includes(data.id)});
      if(action==='publish') complain('Hinweis auf der Ermittlungswand veröffentlicht.');
      if(dialogType==='evidence') {modal.innerHTML=evidenceDialog(state,id);modal.querySelector('#evidence-doc').style.setProperty('--doc-scale',zoom);}
      return;
    }
    case 'narration':
      if(!narrate(words(state),settings.level)) complain('Die Sprachausgabe ist in diesem Browser nicht verfügbar.');
      return;
    case 'install': {
      if(installPrompt) {await installPrompt.prompt();installPrompt=null;}
      else complain('Verwende im Browser „App installieren“ oder „Zum Home-Bildschirm“.');
    }
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-action]');
  if(!button||button.disabled) return;
  event.preventDefault();
  clickAction(button.dataset.action,button).catch(err=>complain(err.message));
});
document.addEventListener('change',event=>{
  const input=event.target;
  if(input.dataset.filter) {
    filters={...filters,[input.dataset.filter]:input.value};
    render();root.querySelector('[data-filter='+input.dataset.filter+']')?.focus({preventScroll:true});
    return;
  }
  if(input.name==='participate') input.form.elements.name.required=input.checked;
  if(input.name==='size'&&input.form?.dataset.form==='create') input.form.elements.minutes.value=duration(input.form.elements.mode.value,Number(input.value),input.form.elements.caseId.value);
  if(input.dataset.action==='mission') clickAction('mission',input).catch(error=>{input.checked=!input.checked;complain(error.message);});
});
document.addEventListener('submit',async event=>{
  const form=event.target;
  if(!form.dataset.form) return;
  event.preventDefault();
  const kind=form.dataset.form, data=new FormData(form);
  const str=key=>String(data.get(key)||'');
  const error=form.querySelector('.form-error');
  if(error) error.textContent='';
  try {
    if(kind==='create') {
      const at=str('event')?new Date(str('event')).getTime():null;
      await send('create',{caseId:str('caseId'),mode:str('mode'),size:Number(str('size')),minutes:Number(str('minutes')),name:str('name'),avatar:Number(str('avatar')),
        participant:data.has('participate'),auto:data.has('auto'),readyAdvance:data.has('readyAdvance'),locked:data.has('closed'),eventAt:at,screen:false});
      closeAny();window.scrollTo(0,0);
    }
    if(kind==='join') {
      await send('join',{code:str('code').trim().toUpperCase(),name:str('name'),avatar:Number(str('avatar')),key:inviteKey,screen:false});
      inviteKey='';closeAny();window.scrollTo(0,0);
    }
    if(kind==='settings') {
      settings={enabled:data.has('sound'),level:Number(str('level')),narration:data.has('narration'),reduced:data.has('reduced')};
      if(settings.enabled) await activate();
      audioSettings(settings);
      document.documentElement.classList.toggle('reduce-motion',settings.reduced);
      localStorage.setItem('mm-settings',JSON.stringify(settings));
      closeAny();
    }
    if(kind==='invite') {
      const result=await send('invite',{name:str('name'),role:str('role')});
      openDialog('invite',inviteDialog(state));
      const link=localLink({room:state.code,invite:result.invited});
      complain('Einladung erstellt.');
      const input=document.createElement('input');
      input.value=link;input.readOnly=true;input.setAttribute('aria-label','Neu erstellter Einladungslink');
      modal.querySelector('.dialog-body').append(input);
    }
    if(kind==='puzzle') await send('puzzle',{order:data.getAll('item')});
    if(kind==='task') await send('task',{choice:Number(str('choice'))});
    if(kind==='note') {await send('note',{text:str('text')});complain('Notizen gespeichert.');}
    if(kind==='link') await send('link',{from:str('from'),to:str('to'),text:str('text')});
    if(kind==='message') {await send('message',{target:str('target'),text:str('text'),evidence:str('attachment')});complain('Nachricht gesendet.');}
    if(kind==='actingVote') await send('actingVote',{target:str('target')});
    if(kind==='vote') await send('vote',{phase:state.phase,suspect:str('suspect'),motive:str('motive'),evidence:data.getAll('proof'),reason:str('reason')});
  } catch(err) {
    if(error&&error.isConnected) error.textContent=err.message;
    else complain(err.message);
  }
});

window.addEventListener('hashchange',enterLink);
window.addEventListener('online',()=>refresh(true));
window.addEventListener('offline',()=>{if(state) connectStatus(true);});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible') refresh(true);});
document.addEventListener('pointerdown',async ()=>{
  if(settings.enabled) {await activate();audioSettings(settings);}
},{once:true});
setInterval(timer,250);
setInterval(()=>refresh(),refreshInterval);
render();
enterLink();
if('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(registration=>{
    registration.addEventListener('updatefound',()=>{
      registration.installing?.addEventListener('statechange',event=>{
        if(event.target.state==='installed'&&navigator.serviceWorker.controller) complain('Eine neue Version ist bereit. Schließe offene App-Fenster, um sie zu laden.');
      });
    });
  }).catch(()=>{});
}
