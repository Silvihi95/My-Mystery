import {request,requestRecording,requestPhoto,subscribe,refreshInterval} from './api.mjs';
import {activate,audioControl,audioSettings,chime,clearRecordings,onAudioChange,playAudio,setSoundscape,stopAudio} from './audio.mjs';
import {audioOwner,clearAudioRoom,selectAudioRoom} from './audio-session.mjs';
import {home,guideView,lobby,game,createDialog,joinDialog,settingsDialog,inviteDialog,evidenceDialog,soloEvidenceDialog,dialogFrame,duration,e,findEvidence} from './views.mjs';
import {soloView} from './solo.mjs';
import qrcode from './assets/qrcode.mjs';

const root=document.querySelector('#app');
const modal=document.querySelector('#modal');
const toast=document.querySelector('#toast');
const audioPlayer=document.querySelector('#audio-player');
const readJSON=key=>{try {return JSON.parse(localStorage.getItem(key));} catch {return null;}};
let session=readJSON('mm-room');
let solo=null,soloTab='scene',soloSelection='',soloBusy=false;
const soloRecent=readJSON('mm-solo-recent')??{};
const roomHistory=readJSON('mm-room-history')??{};
const completed=readJSON('mm-completed')??{};
const soloKey=id=>'mm-solo-'+id;
const soloLocal=()=>readJSON(soloKey(solo.caseId))??{};
function storeSoloLocal(value) {
  try {
    localStorage.setItem(soloKey(solo.caseId),JSON.stringify(value));
    return true;
  } catch {
    complain('Der Browser konnte die lokalen Aufzeichnungen nicht speichern.');
    return false;
  }
}
const savedSettings=readJSON('mm-settings');
let settings={enabled:false,voice:savedSettings?.level??.8,music:savedSettings?.level??.27,
  environment:savedSettings?.level??.45,narration:false,reduced:false,...savedSettings};
if(savedSettings&&savedSettings.voice===undefined&&savedSettings.narration) settings.enabled=true;
let audioGesture=false;
function audioAnchor() {
  if(modal.open&&audioPlayer.parentElement!==modal) modal.append(audioPlayer);
  else if(!modal.open&&audioPlayer.parentElement!==document.body) document.body.insertBefore(audioPlayer,toast);
}
onAudioChange(track=>{
  const focus=audioPlayer.contains(document.activeElement);
  audioPlayer.hidden=!track;
  if(!track) {audioPlayer.replaceChildren();return;}
  const statuses={playing:'Wiedergabe',loading:'Aufnahme wird geladen',paused:'Pausiert',ended:'Beendet',
    transcript:'Aufnahme nicht verfügbar. Das Transkript bleibt lesbar.'};
  const action=(id,label)=>'<button type="button" class="btn ghost" data-action="audio-'+id+'">'+label+'</button>';
  audioPlayer.innerHTML='<div class="audio-caption"><strong>'+e(track.title)+'</strong><span role="status">'+
    e(statuses[track.status])+'</span></div><div class="audio-controls">'+
    (track.status==='playing'?action('pause','Pause'):track.status==='paused'?action('resume','Fortsetzen'):'')+
    action('repeat','Wiederholen')+action('close','Wiedergabe beenden')+'</div>';
  if(focus) audioPlayer.querySelector('button').focus({preventScroll:true});
  audioAnchor();
});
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
let photoController,photoUrl;
function releasePhoto() {
  photoController?.abort();
  photoController=undefined;
  if(photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl=undefined;
}
async function loadPhoto(scope,id) {
  releasePhoto();
  const image=modal.querySelector('[data-protected-photo]');
  if(!image) return;
  const status=modal.querySelector('[data-photo-status]');
  const controller=new AbortController();
  photoController=controller;
  try {
    const blob=await requestPhoto({...scope,id},controller.signal);
    if(photoController!==controller) return;
    photoUrl=URL.createObjectURL(blob);
    image.src=photoUrl;
    image.hidden=false;
    status.hidden=true;
  } catch(error) {
    if(!controller.signal.aborted) status.textContent=error.message;
  }
}
function roomPhoto(id) {
  if(state?.code) void loadPhoto({scope:'room',code:state.code},id);
}
function openDialog(kind,markup) {
  releasePhoto();
  if(!modal.open) lastFocus=document.activeElement;
  modal.className='';
  dialogType=kind;
  modal.innerHTML=markup;
  if(!modal.open) modal.showModal();
  audioAnchor();
}
modal.addEventListener('close',()=>{
  releasePhoto();
  dialogType='';
  evidenceId='';
  audioAnchor();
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
  root.innerHTML=solo?soloView(solo,soloTab,soloSelection,soloLocal()):state?(state.phase<0?lobby(state):game(state,section,offline)):page==='guide'?guideView():home(session,filters,soloRecent,roomHistory,completed);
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
function refreshSound() {
  const permitted=audioOwner()&&!document.hidden;
  audioSettings(settings,permitted);
  setSoundscape(permitted&&settings.enabled?(solo?.caseId||state?.caseId):null,solo?.result?6:solo?.phase??state?.phase??0);
}
function chooseSoundDevice() {
  const room=settings.enabled&&!document.hidden&&(solo?'solo':state?.host&&!state.screen?state.code:'');
  selectAudioRoom(room||'',refreshSound);
  refreshSound();
}
function unlockSound() {
  audioGesture=true;
  return activate().then(chooseSoundDevice);
}
function syncAudio(next,previous) {
  chooseSoundDevice();
  if(next.phase<0||!audioGesture||!audioOwner()) return;
  const advanced=next.code!==previous?.code||next.phase!==previous?.phase;
  const newEvidence=next.evidence?.length>(previous?.evidence?.length||0);
  if(next.code!==previous?.code) clearRecordings();
  else if(advanced) stopAudio();
  if(advanced||newEvidence) chime(next.phase===6);
  if(settings.narration&&advanced) playStory(true);
}
function clip(payload,optional=false) {
  const scope=solo?{scope:'solo',caseId:solo.caseId}:{scope:'room',code:state.code,screen:state.screen};
  const query={...scope,...payload};
  return {optional,key:JSON.stringify(query),load:signal=>requestRecording(query,signal)};
}
function playStory(automatic=false,intro=false) {
  const finale=solo?.result||state?.finale;
  const passage=solo||state;
  if(!passage) return;
  const phase=finale?6:solo&&(intro||!solo.visited)?0:passage.phase;
  const text=phase===0?(passage.introTranscript||passage.chapter?.audioTranscript):passage.chapter?.audioTranscript||passage.chapter?.text;
  if(automatic&&(finale||!text||text.length>220)) return;
  const title=finale?'Rekonstruktion':phase===0?'Einleitung':passage.chapter?.title;
  const cues={snow:'wind',testament:'rain',nordlicht:'wind',abfahrt:'wind',nebel:'rain',zimmer307:'steps',kunst:'steps'};
  const cue=phase===0&&!automatic&&cues[passage.caseId.replace(/-41$/,'')];
  const parts=[...(cue?[{cue}]:[]),clip({kind:'story',phase})];
  if(phase===0&&!automatic&&(passage.openingScenes??passage.chapter?.openingScenes??true)&&(passage.introTranscript||passage.chapter?.audioTranscript)) {
    const stagePart=part=>clip({kind:'intro-scene',part},true);
    parts.push({beat:5100},stagePart(0),stagePart(1),{beat:5800},stagePart(2),{beat:4600},stagePart(3));
  }
  if(solo&&finale&&finale.extendedAudio) parts.push(clip({kind:'reconstruction'}));
  if(finale?.extendedAudio) parts.push({beat:4700},clip({kind:'finale-extra'}));
  if(phase>=1&&phase<=4&&passage.chapter?.extendedAudio) {
    parts.push({beat:4200},clip({kind:'chapter-extra',phase}));
  }
  playAudio({title,parts,automatic});
}
function interviewParts(person,scene) {
  return scene.transcript.flatMap(turn=>{
    if(turn.id) {
      const target={suspect:person,id:turn.id};
      return [clip({kind:'question',...target}),clip({kind:'answer',...target})];
    }
    const target={suspect:person,phase:scene.phase,part:turn.part};
    return [clip({kind:'scene-question',...target}),clip({kind:'scene-answer',...target})];
  });
}
let interviewPending=false;
async function listenInterview(suspect,scenePhase) {
  if(interviewPending) return;
  if(!settings.enabled) return complain('Schalte Audio in den Einstellungen ein.');
  const epoch=viewEpoch, phase=solo?.phase??state?.phase;
  await unlockSound();
  if(epoch!==viewEpoch||phase!==(solo?.phase??state?.phase)) return;
  if(!audioOwner()) return complain('Die Wiedergabe ist dem aktiven Gerät der Spielleitung vorbehalten.');
  if(interviewPending) return;
  const here=()=>epoch===viewEpoch&&phase===(solo?.phase??state?.phase)&&audioOwner();
  const dossier=()=>solo?.suspects.find(person=>person.id===suspect)||
    state?.interviews?.find(person=>person.id===suspect);
  const title=solo?.suspects.find(person=>person.id===suspect)?.name||
    state?.cards.find(person=>person.id===suspect)?.name;
  const scene=()=>dossier()?.scenes?.find(item=>item.phase===scenePhase);
  if(!title||!scene()) return;
  interviewPending=true;
  try {
    if(!scene().ready) {
      if(solo) await soloAction('interview',suspect,{phase,scenePhase});
      else if(state.uid) await send('interview',{suspect,phase,scenePhase});
    }
    if(!here()) return;
    const complete=scene();
    if(complete?.ready) playAudio({title,parts:interviewParts(suspect,complete)});
  } finally {interviewPending=false;}
}
function startListening(action,data,automatic=false) {
  if(!settings.enabled) {
    if(!automatic) complain('Schalte Audio in den Einstellungen ein.');
    return;
  }
  if(!audioOwner()) {
    if(!automatic) complain('Die Wiedergabe ist dem aktiven Gerät der Spielleitung vorbehalten.');
    return;
  }
  void unlockSound();
  if(action==='narration'||action==='intro') {playStory(false,action==='intro');return;}
  if(action==='listen-evidence') {
    const item=solo?(solo.evidence.find(lead=>lead.id===data.id&&lead.read)||
      solo.result?.proof.find(lead=>lead.id===data.id)):findEvidence(state,data.id);
    if(item?.audio) playAudio({title:item.audio.kind,
      parts:item.audio.parts.map((part,index)=>part.cue?{cue:part.cue}:clip({kind:'evidence',id:item.id,part:index}))});
    return;
  }
  const person=solo?.suspects.find(s=>s.id===data.suspect)||state?.cards.find(s=>s.id===data.suspect);
  const interview=solo?person:state?.interviews?.find(s=>s.id===data.suspect);
  const question=interview?.questions.find(item=>item.id===data.question);
  if(question?.answer&&(!automatic||question.answer.length<=220)) {
    const target={suspect:data.suspect,id:data.question};
    const parts=[clip({kind:'answer',...target})];
    if(question.audioQuestion) parts.unshift(clip({kind:'question',...target}));
    playAudio({title:person.name,parts,automatic});
  }
}
function apply(data,sentAt=Date.now(),preserve=true) {
  connectStatus(false);
  if(data.unchanged) {
    offset=data.now-(Date.now()+sentAt)/2;
    timer();
    return;
  }
  if(!data.state) return;
  solo=null;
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
  if(!state.screen) {
    const slot=state.caseId+':'+state.mode;
    roomHistory[slot]=session;
    try {
      localStorage.setItem('mm-room-history',JSON.stringify(roomHistory));
      if(state.phase===6) markCompleted(slot);
    } catch {}
  }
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
function markCompleted(slot) {
  completed[slot]=true;
  try {localStorage.setItem('mm-completed',JSON.stringify(completed));} catch {}
}
function forgetRoom(code) {
  for(const [slot,entry] of Object.entries(roomHistory)) if(entry.code===code) delete roomHistory[slot];
  try {localStorage.setItem('mm-room-history',JSON.stringify(roomHistory));} catch {}
}
function leave(clear=false) {
  viewEpoch++;
  unsubscribe?.();unsubscribe=null;trackedCode=null;
  solo=null;state=null;section='chapter';page='home';offline=false;
  clearAudioRoom(refreshSound);
  clearRecordings();
  if(clear) {forgetRoom(session?.code);localStorage.removeItem('mm-room');session=null;}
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
const soloCommands={
  open:'soloOpen',reload:'soloOpen',scene:'soloScene',inspect:'soloInspect',trace:'soloInspect',ask:'soloAsk',interview:'soloInterview',
  advance:'soloAdvance',hint:'soloHint',unlink:'soloUnlink',link:'soloLink',
  deduce:'soloDeduce',accuse:'soloAccuse',restart:'soloRestart'
};
function focusSoloSection() {
  root.querySelector('#solo-section, .solo-panel h2')?.focus({preventScroll:true});
}
async function soloAction(kind,id,fields={}) {
  if(kind==='tab') {
    soloTab=id;soloSelection='';render();focusSoloSection();return;
  }
  if(soloBusy) return;
  if(kind==='trace'&&solo.evidence.some(lead=>lead.id===id&&lead.read)) {
    soloTab='evidence';soloSelection=id;render();
    Array.from(root.querySelectorAll('[data-solo-key]')).find(el=>el.dataset.soloKey===id)?.querySelector('summary').focus();
    return;
  }
  if(kind==='restart'&&!window.confirm('Diesen abgeschlossenen Fall erneut beginnen? Deine persönlichen Notizen bleiben erhalten.')) return;
  const caseId=kind==='open'?id:solo.caseId;
  const epoch=viewEpoch;
  soloBusy=true;
  const source=document.activeElement;
  if(source instanceof HTMLButtonElement) source.disabled=true;
  try {
    const data=await request({action:soloCommands[kind],caseId,rev:solo?.rev,id,...fields});
    if(epoch!==viewEpoch) return;
    if(kind==='open') leave();
    solo=data.solo;
    soloRecent[caseId]=true;
    if(solo.result) markCompleted(caseId+':solo');
    try {localStorage.setItem('mm-solo-recent',JSON.stringify(soloRecent));} catch {}
    if(kind==='restart') {
      clearRecordings();
      storeSoloLocal({...soloLocal(),draft:{}});
    }
    if(['open','restart','advance'].includes(kind)) soloTab='scene';
    if(kind==='trace') soloTab='evidence';
    soloSelection=kind==='deduce'?'task-'+fields.id:['ask','inspect','trace'].includes(kind)?id:'';
    render();
    const detail=Array.from(root.querySelectorAll('[data-solo-key]')).find(el=>el.dataset.soloKey===soloSelection);
    if(detail) detail.querySelector('summary').focus();
    else if(kind==='hint'&&soloTab==='scene') {
      const hintsPanel=root.querySelector('.solo-panel > summary');
      hintsPanel.parentElement.open=true;
      hintsPanel.focus();
    } else focusSoloSection();
    if(['open','advance','accuse','restart'].includes(kind)) window.scrollTo(0,0);
    chooseSoundDevice();
    if(kind==='ask'&&settings.narration&&audioGesture) {
      const person=solo.suspects.find(s=>s.questions.some(q=>q.id===id));
      if(person) startListening('listen-answer',{suspect:person.id,question:id},true);
    }
    if(kind==='advance') stopAudio();
    if(audioGesture&&['open','scene','advance','accuse'].includes(kind)) {
      chime(kind==='accuse');
      if(settings.narration&&['open','scene'].includes(kind)) playStory(true);
    }
  } finally {
    soloBusy=false;
    if(source instanceof HTMLButtonElement&&source.isConnected) source.disabled=false;
  }
}
async function clickAction(action,element) {
  const data=element.dataset;
  if(action.startsWith('solo-')) return soloAction(action.slice(5),data.id);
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
    case 'resume-case': {
      const room=roomHistory[data.slot];
      if(!room) return;
      try {await send('state',room);}
      catch(error) {
        if([403,404].includes(error.status)) {
          if(session?.code===room.code) leave(true);
          else {forgetRoom(room.code);render();}
        }
        throw error;
      }
      return;
    }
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
    case 'ask':
      await send('ask',{suspect:data.suspect,question:data.question});
      if(settings.narration&&audioGesture&&audioOwner()) startListening('listen-answer',data,true);
      return;
    case 'unlink': await send('link',{from:data.from,to:data.to,remove:true});return;
    case 'mission': await send('mission',{id:data.id,value:element.checked});return;
    case 'evidence':
      evidenceId=data.id;zoom=1;openDialog('evidence',evidenceDialog(state,evidenceId));roomPhoto(evidenceId);return;
    case 'document-solo': {
      const epoch=viewEpoch;
      const selection=solo?.evidence.find(lead=>lead.id===data.id);
      if(selection&&!selection.read) await soloAction('inspect',data.id);
      if(epoch!==viewEpoch) return;
      const item=solo?.evidence.find(lead=>lead.id===data.id&&lead.read)||
        solo?.result?.proof.find(lead=>lead.id===data.id);
      if(!item) return;
      zoom=1;
      openDialog('solo-evidence',soloEvidenceDialog(item,solo.evidence.filter(lead=>lead.read),solo.caseId));
      void loadPhoto({scope:'solo',caseId:solo.caseId},data.id);
      return;
    }
    case 'zoom-in': case 'zoom-out':
      zoom=Math.min(2,Math.max(.8,zoom+(action==='zoom-in'?.2:-.2)));
      modal.querySelector('#evidence-doc').style.setProperty('--doc-scale',zoom);return;
    case 'evidence-full': modal.classList.toggle('full');return;
    case 'pin': case 'publish': {
      const id=evidenceId;
      await send(action,{id:data.id,value:!state.pinned.includes(data.id)});
      if(action==='publish') complain('Hinweis auf der Ermittlungswand veröffentlicht.');
      if(dialogType==='evidence') {modal.innerHTML=evidenceDialog(state,id);roomPhoto(id);audioAnchor();modal.querySelector('#evidence-doc').style.setProperty('--doc-scale',zoom);}
      return;
    }
    case 'listen-interview': return listenInterview(data.suspect,Number(data.phase));
    case 'intro': case 'narration': case 'listen-answer': case 'listen-evidence': startListening(action,data);return;
    case 'audio-pause': case 'audio-resume': case 'audio-repeat': audioControl(action.slice(6));return;
    case 'audio-close': stopAudio();return;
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
  if(solo&&input.form?.dataset.form==='solo-accuse') {
    storeSoloLocal({...soloLocal(),draft:Object.fromEntries(new FormData(input.form))});
  }
  if(input.dataset.filter) {
    filters={...filters,[input.dataset.filter]:input.value};
    render();root.querySelector('[data-filter='+input.dataset.filter+']')?.focus({preventScroll:true});
    return;
  }
  if(input.name==='participate') input.form.elements.name.required=input.checked;
  if(input.name==='size'&&input.form?.dataset.form==='create') input.form.elements.minutes.value=duration(input.form.elements.mode.value,Number(input.value),input.form.elements.caseId.value);
  if(input.dataset.action==='mission') clickAction('mission',input).catch(error=>{input.checked=!input.checked;complain(error.message);});
});
document.addEventListener('input',event=>{
  if(!solo||event.target.id!=='solo-notes') return;
  const saved=storeSoloLocal({...soloLocal(),note:event.target.value});
  const status=root.querySelector('#solo-note-status');
  const message=saved?'In diesem Browser gespeichert.':'Speichern fehlgeschlagen.';
  if(status.textContent!==message) status.textContent=message;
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
    if(kind==='solo-link') await soloAction('link','',{from:str('from'),to:str('to'),kind:str('kind'),text:str('text')});
    if(kind==='solo-deduce') await soloAction('deduce','',{id:Number(form.dataset.id),choice:Number(str('choice'))});
    if(kind==='solo-accuse') {
      const order=solo.reconstruction.items.map((_,i)=>str('event'+i));
      if(new Set(order).size!==order.length) throw new Error('Ordne jedes Ereignis genau einmal ein.');
      if(str('proof')===str('extra')) throw new Error('Wähle zwei verschiedene Beweise.');
      if(window.confirm('Anklage endgültig abgeben und die Auflösung öffnen?')) {
        await soloAction('accuse','',{order,suspect:str('suspect'),motive:str('motive'),proof:[str('proof'),str('extra')].filter(Boolean)});
      }
    }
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
      settings={enabled:data.has('sound'),voice:Number(str('voice')),music:Number(str('music')),
        environment:Number(str('environment')),narration:data.has('narration'),reduced:data.has('reduced')};
      if(settings.enabled) await unlockSound();
      chooseSoundDevice();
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
document.addEventListener('visibilitychange',()=>{
  chooseSoundDevice();
  if(!document.hidden) refresh(true);
});
const warmAudio=()=>{if(settings.enabled) void unlockSound();};
document.addEventListener('pointerdown',warmAudio);
document.addEventListener('keydown',warmAudio);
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
