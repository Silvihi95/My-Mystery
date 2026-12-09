const profiles={
  snow:{filter:540,noise:.72,shape:'fire'},
  testament:{filter:1650,noise:.48,shape:'clock',rain:true},
  luxus:{filter:320,noise:.25,shape:'hum'},
  maske:{filter:750,noise:.34,shape:'hall'},
  nordlicht:{filter:920,noise:.60,shape:'wind'},
  hochzeit:{filter:340,noise:.38,shape:'room'},
  abfahrt:{filter:650,noise:.62,shape:'lift'},
  mallorca:{filter:1050,noise:.4,shape:'terrace'},
  nebel:{filter:1220,noise:.57,shape:'rain',rain:true},
  bord:{filter:345,noise:.57,shape:'liner'},
  zimmer307:{filter:640,noise:.24,shape:'hotel'},
  kunst:{filter:390,noise:.23,shape:'gallery'}
};
let context,music,environment,effects,voices,scene,noiseBuffer,room='',allowed=false;
let scoreRequest,score,phase=0;
let config={enabled:false,voice:.8,music:.3,environment:.45};
let track,timer,listening=()=>{},decodedBytes=0;
const decoded=new Map();
const target=(parameter,value,time=.12)=>parameter.setTargetAtTime(value,context.currentTime,time);
export async function activate() {
  try {
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!context&&Audio) {
      context=new Audio();
      music=context.createGain();environment=context.createGain();effects=context.createGain();voices=context.createGain();
      for(const bus of [music,environment,effects,voices]) {bus.gain.value=0;bus.connect(context.destination);}
    }
    await context?.resume();
    mix();
    beginScene();
  } catch { /* Speech and the transcript remain available. */ }
}
function mix() {
  if(!context) return;
  const active=allowed&&config.enabled;
  const speech=track?.status==='loading'||track?.status==='playing'&&!track.parts[track.index]?.beat;
  const tension=Math.min(5,Math.max(0,phase))/5;
  const duck=speech?.12:1;
  const recovery=speech?.07:.45;
  target(music.gain,active?config.music*(.72+tension*.28)*duck:0,recovery);
  target(environment.gain,active?config.environment*.18*duck:0,recovery);
  target(effects.gain,active?config.environment*.18*duck:0,recovery);
  if(score) {
    target(score.filter.frequency,phase===6?1500:2100+tension*2500,.65);
    target(score.source.playbackRate,phase===6?.95:1+tension*.055,.65);
  }
  target(voices.gain,active?config.voice:0);
}
export function audioSettings(settings,permission) {
  config=settings;
  allowed=permission;
  if(!allowed||!config.enabled||!config.voice) stopAudio();
  mix();
  if(!config.music) endScore();
}
function noise() {
  if(noiseBuffer) return noiseBuffer;
  noiseBuffer=context.createBuffer(1,context.sampleRate*24,context.sampleRate);
  const buffer=noiseBuffer.getChannelData(0);
  let brown=0;
  for(let i=0;i<buffer.length;i++) {
    brown=(brown+(Math.random()*2-1)*.025)/1.025;
    buffer[i]=brown*2.7;
  }
  return noiseBuffer;
}
function oscillator(freq,bus,gain=.2,type='sine') {
  const node=context.createOscillator(),level=context.createGain();
  node.type=type;node.frequency.value=freq;level.gain.value=gain;
  node.connect(level).connect(bus);
  return {node,level};
}
function texture(shape) {
  const events={
    wind:[[.1,1.3,36,.12],[3.1,1.8,31,.10]],
    clock:[[.24,.035,940,.18],[1.24,.035,750,.13],[2.24,.035,940,.18],[3.24,.035,750,.13],[4.24,.035,940,.18],[5.24,.035,750,.13]],
    fire:[[.21,.06,525,.20],[1.18,.03,680,.12],[1.55,.09,380,.16],[3.36,.1,570,.19],[5.3,.07,490,.15]],
    hum:[[.3,2.1,116,.11],[3.7,1.2,173,.09]],
    hall:[[.3,.3,65,.24],[1.2,.26,65,.16],[2.12,.34,73,.21],[3.05,.26,65,.19],[4.85,.29,73,.19]],
    rain:[[.1,.08,870,.12],[.78,.07,1100,.11],[1.29,.1,590,.15],[2.57,.14,720,.15],[3.31,.08,950,.12],[4.43,.19,620,.13],[5.57,.07,850,.13]],
    room:[[1.02,.37,860,.06],[1.07,.26,1180,.06],[3.5,.5,234,.09],[4.12,.72,196,.07]],
    lift:[[.4,1.3,48,.09],[1.02,.16,220,.11],[3.8,1.2,76,.09],[4.4,.15,260,.07]],
    terrace:[[.5,.29,3190,.075],[1.6,.48,2710,.065],[2.5,2.4,106,.07],[5,.55,2970,.065]],
    coast:[[.26,1.62,65,.14],[2.36,2.1,49,.16],[4.9,.87,72,.13]],
    liner:[[.1,2.2,31,.13],[2.58,2.8,51,.10],[3.2,.3,156,.05],[5.06,.53,87,.09]],
    hotel:[[.23,.29,131,.08],[1.51,.13,103,.14],[3.23,.25,205,.08],[5.11,.41,115,.07]],
    gallery:[[.91,.56,207,.06],[1.12,.29,260,.06],[3.45,.49,185,.07],[4.8,.12,630,.035]]
  };
  const rendered=context.createBuffer(1,context.sampleRate*24,context.sampleRate);
  const buffer=rendered.getChannelData(0);
  for(let block=0;block<4;block++) {
    for(const [offset,duration,pitch,loudness] of events[shape]) {
      const timing=shape==='clock'?0:Math.random()*.32;
      const start=Math.floor((block*6+offset+timing)*context.sampleRate);
      const length=Math.min(buffer.length-start,Math.floor(duration*context.sampleRate));
      const register=shape==='clock'?pitch:pitch*(.92+Math.random()*.16);
      const level=loudness*(.7+Math.random()*.4);
      const grain=['fire','rain','wind','terrace','liner','lift'].includes(shape)?.58:.14;
      for(let i=0;i<length;i++) {
        const t=i/context.sampleRate;
        const envelope=Math.sin(Math.PI*i/length)**2;
        const tone=Math.sin(2*Math.PI*register*t);
        buffer[start+i]+=level*envelope*(tone*(1-grain)+(Math.random()*2-1)*grain);
      }
    }
  }
  const layer=context.createBufferSource();
  layer.buffer=rendered;layer.loop=true;layer.connect(environment);
  return layer;
}
function endScore() {
  scoreRequest?.abort();
  scoreRequest=null;
  if(!score) return;
  const {source,filter,level}=score;
  score=null;
  target(level.gain,0,.065);
  source.onended=()=>{source.disconnect();filter.disconnect();level.disconnect();};
  source.stop(context.currentTime+.28);
}

const soundscapeId=id=>id?.replace(/-(?:35|40|41)$/,'');

async function beginScore() {
  if(score||scoreRequest||!room||!Object.hasOwn(profiles,soundscapeId(room))||!allowed||!config.enabled||
    !config.music||context?.state!=='running') return;
  const controller=new AbortController();
  scoreRequest=controller;
  try {
    const url=new URL('./assets/music/'+soundscapeId(room)+'.mp3',import.meta.url);
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok) return;
    const buffer=await context.decodeAudioData(await response.arrayBuffer());
    if(scoreRequest!==controller||!allowed||!config.enabled||!config.music) return;
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),level=context.createGain();
    source.buffer=buffer;
    source.loop=true;
    filter.type='lowpass';
    filter.frequency.value=2100;
    level.gain.value=0;
    source.connect(filter).connect(level).connect(music);
    score={source,filter,level};
    source.start();
    target(level.gain,1,.28);
    mix();
  } catch { /* Environmental audio remains available during a download failure. */ }
  finally {if(scoreRequest===controller) scoreRequest=null;}
}

function endScene() {
  endScore();
  if(!scene) return;
  for(const node of scene) {node.stop();node.disconnect();}
  scene=null;
}

function beginScene() {
  if(!room||!Object.hasOwn(profiles,soundscapeId(room))||!allowed||!config.enabled||context?.state!=='running') return;
  void beginScore();
  if(scene) return;
  const profile=profiles[soundscapeId(room)];
  const bed=context.createBufferSource(),filter=context.createBiquadFilter(),level=context.createGain();
  filter.type=profile.rain?'highpass':profile.shape==='hall'?'bandpass':'lowpass';
  filter.frequency.value=profile.filter;
  bed.buffer=noise();bed.loop=true;level.gain.value=profile.noise;
  bed.connect(filter).connect(level).connect(environment);
  const tremolo=oscillator(profile.rain?2.1:profile.shape==='liner'?.29:.17,level.gain,profile.noise*.36);
  scene=[bed,texture(profile.shape),tremolo.node];
  for(const node of scene) node.start();
}

export function setSoundscape(caseId,progress=0) {
  phase=progress;
  if(room!==caseId) {room=caseId;endScene();}
  beginScene();
  mix();
}
export function chime(finale=false) {
  if(!allowed||!config.enabled||context?.state!=='running'||track?.status==='playing') return;
  toneSequence(finale?[220,261.63,329.63,440]:[329.63,440],.15,effects);
}
function toneSequence(pitches,step,bus) {
  const now=context.currentTime;
  return pitches.map((pitch,index)=>{
    const at=now+index*step;
    const {node,level}=oscillator(pitch,bus);
    level.gain.setValueAtTime(.001,at);
    level.gain.exponentialRampToValueAtTime(.45,at+.025);
    level.gain.exponentialRampToValueAtTime(.001,at+step*.92);
    node.start(at);node.stop(at+step);
    return node;
  });
}
function cueNodes(name) {
  if(context?.state!=='running') return [];
  // Investigation cues share the voice volume and are independent of ambience.
  const bus=context.createGain();
  bus.gain.value=config.voice*.16;bus.connect(context.destination);
  const noises={radio:[1200,'highpass',.35],wind:[420,'lowpass',.58],rain:[1650,'highpass',.54]};
  if(noises[name]) {
    const [frequency,type,duration]=noises[name];
    const node=context.createBufferSource(),filter=context.createBiquadFilter(),fade=context.createGain();
    const now=context.currentTime;
    filter.type=type;filter.frequency.value=frequency;
    fade.gain.setValueAtTime(0,now);
    fade.gain.linearRampToValueAtTime(.85,now+.08);
    fade.gain.linearRampToValueAtTime(0,now+duration);
    node.buffer=noise();node.connect(filter).connect(fade).connect(bus);node.start();node.stop(now+duration);
    node.onended=()=>bus.disconnect();
    return [node];
  }
  const pitch={mailbox:[720],phone:[480,480],recorder:[980],door:[155,265],steps:[95,85],motor:[90],murmur:[145,112,137],double:[720,720],triple:[720,720,720]}[name]??[980];
  const nodes=toneSequence(pitch,{mailbox:.43,motor:.42,door:.09,steps:.23,murmur:.13,double:.18,triple:.17}[name]??.19,bus);
  nodes.at(-1).onended=()=>bus.disconnect();
  return nodes;
}
function cancelPart(remember=false) {
  clearTimeout(timer);
  track?.request?.abort();
  if(!track) return;
  track.request=null;
  if(remember&&track.status==='playing'&&track.parts[track.index]?.beat) {
    track.offset+=Math.max(0,context.currentTime-track.startedAt);
  }
  if(track.source) {
    if(remember) track.offset+=Math.max(0,context.currentTime-track.startedAt);
    track.source.onended=null;
    try {track.source.stop();} catch {}
    track.source.disconnect();
    track.source=null;
  }
  for(const node of track.nodes??[]) {try {node.stop();} catch {}}
  track.nodes=null;
}
function notify() {
  mix();
  listening(track?{title:track.title,status:track.status,index:track.index,total:track.parts.length}:null);
}
function advance(active) {
  if(track!==active||active.status!=='playing') return;
  active.index++;
  active.offset=0;
  active.buffer=null;
  void runPart();
}
function rememberBuffer(key,buffer) {
  const bytes=buffer.length*buffer.numberOfChannels*4;
  if(bytes>24*1024*1024) return;
  while(decodedBytes+bytes>24*1024*1024&&decoded.size) {
    const [old,entry]=decoded.entries().next().value;
    decodedBytes-=entry.bytes;
    decoded.delete(old);
  }
  decoded.set(key,{buffer,bytes});
  decodedBytes+=bytes;
}
async function runPart() {
  const active=track;
  if(!context) {active.status='transcript';notify();return;}
  if(active.index>=active.parts.length) {active.status='ended';notify();return;}
  const part=active.parts[active.index];
  if(part.beat) {
    active.status='playing';
    active.startedAt=context.currentTime;
    timer=setTimeout(()=>advance(active),Math.max(0,part.beat-active.offset*1000));
    notify();
    return;
  }
  if(part.cue) {
    active.status='playing';
    active.nodes=cueNodes(part.cue);
    timer=setTimeout(()=>advance(active),({mailbox:520,wind:650,rain:600,steps:520,motor:480,double:440,triple:580})[part.cue]??440);
    notify();
    return;
  }
  const controller=new AbortController();
  active.request=controller;
  try {
    let buffer=active.buffer??decoded.get(part.key)?.buffer;
    if(!buffer) {
      active.status='loading';
      notify();
      const timeout=setTimeout(()=>controller.abort(),16000);
      try {
        const bytes=await part.load(controller.signal);
        if(track!==active||active.request!==controller) return;
        buffer=await context.decodeAudioData(bytes);
      } finally {clearTimeout(timeout);}
      if(track!==active||active.request!==controller) return;
      rememberBuffer(part.key,buffer);
    }
    active.request=null;
    active.buffer=buffer;
    if(active.automatic&&buffer.duration>18) {
      active.status='paused';
      notify();
      return;
    }
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.connect(voices);
    active.source=source;
    active.startedAt=context.currentTime;
    active.status='playing';
    source.onended=()=>{
      source.disconnect();
      if(active.source!==source) return;
      active.source=null;
      advance(active);
    };
    source.start(0,Math.min(active.offset,Math.max(0,buffer.duration-.02)));
    notify();
  } catch {
    if(track!==active||active.request!==controller&&active.request!==null||active.status==='paused') return;
    active.request=null;
    if(part.optional) {
      active.status='playing';
      advance(active);
      return;
    }
    active.status='transcript';
    notify();
  }
}
export const onAudioChange=handler=>{listening=handler;notify();};
export function playAudio({title,parts,automatic=false}) {
  if(!allowed||!config.enabled||!config.voice||!parts.length) return false;
  stopAudio();
  track={title,parts,automatic,index:0,offset:0,status:'loading'};
  void runPart();
  return true;
}
export function audioControl(action) {
  if(!track) return;
  cancelPart(action==='pause');
  if(action==='pause') {track.status='paused';notify();return;}
  track.automatic=false;
  if(action==='repeat') {if(track.index!==0) track.buffer=null;track.index=0;track.offset=0;}
  void runPart();
}
export function stopAudio() {cancelPart();track=null;notify();}
export function clearRecordings() {stopAudio();decoded.clear();decodedBytes=0;}
