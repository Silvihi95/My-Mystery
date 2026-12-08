const profiles={
  snow:{filter:480,noise:.72,notes:[49,73.42,98],shape:'wind'},
  testament:{filter:1400,noise:.42,notes:[55,82.41,130.81],shape:'fire'},
  luxus:{filter:270,noise:.33,notes:[61.74,92.5,138.59],shape:'hum'},
  maske:{filter:750,noise:.37,notes:[46.25,69.3,103.83],shape:'hall'},
  nordlicht:{filter:900,noise:.60,notes:[51.91,77.78,116.54],shape:'rain'},
  hochzeit:{filter:340,noise:.38,notes:[55,65.41,98],shape:'room'},
  abfahrt:{filter:530,noise:.62,notes:[43.65,65.41,103.83],shape:'lift'},
  mallorca:{filter:880,noise:.36,notes:[58.27,87.31,130.81],shape:'terrace'},
  nebel:{filter:350,noise:.61,notes:[41.2,61.74,82.41],shape:'coast'},
  bord:{filter:215,noise:.46,notes:[48.99,73.42,110],shape:'liner'},
  zimmer307:{filter:640,noise:.32,notes:[46.25,69.3,92.5],shape:'hotel'},
  kunst:{filter:390,noise:.28,notes:[61.74,82.41,123.47],shape:'gallery'}
};
let context,music,environment,effects,voices,scene,noiseBuffer,room='',allowed=false;
let config={enabled:false,voice:.8,music:.3,environment:.45};
let track,timer,listening=()=>{},decodedBytes=0;
const decoded=new Map();
const target=(gain,value)=>gain.gain.setTargetAtTime(value,context.currentTime,.12);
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
  } catch { /* Speech and the transcript remain available. */ }
}
function mix() {
  if(!context) return;
  const active=allowed&&config.enabled;
  const duck=track?.status==='playing'?.13:1;
  target(music,active?config.music*.09*duck:0);
  target(environment,active?config.environment*.11*duck:0);
  target(effects,active?config.environment*.13*duck:0);
  target(voices,active?config.voice:0);
}
export function audioSettings(settings,permission) {
  config=settings;
  allowed=permission;
  if(!allowed||!config.enabled||!config.voice) stopAudio();
  mix();
}
function noise() {
  if(noiseBuffer) return noiseBuffer;
  noiseBuffer=context.createBuffer(1,context.sampleRate*6,context.sampleRate);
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
    fire:[[.21,.06,525,.20],[1.18,.03,680,.12],[1.55,.09,380,.16],[3.36,.1,570,.19],[5.3,.07,490,.15]],
    hum:[[.3,2.1,116,.11],[3.7,1.2,173,.09]],
    hall:[[.3,.3,65,.24],[1.2,.26,65,.16],[2.12,.34,73,.21],[3.05,.26,65,.19],[4.85,.29,73,.19]],
    rain:[[.1,.08,870,.12],[.78,.07,1100,.11],[1.29,.1,590,.15],[2.57,.14,720,.15],[3.31,.08,950,.12],[4.43,.19,620,.13],[5.57,.07,850,.13]],
    room:[[1.02,.37,860,.06],[1.07,.26,1180,.06],[3.5,.5,234,.09],[4.12,.72,196,.07]],
    lift:[[.4,1.3,48,.09],[1.02,.16,220,.11],[3.8,1.2,76,.09],[4.4,.15,260,.07]],
    terrace:[[.5,.11,1490,.05],[1.6,.18,1120,.05],[2.5,1.4,194,.05],[5,.12,1370,.05]],
    coast:[[.26,1.62,65,.14],[2.36,2.1,49,.16],[4.9,.87,72,.13]],
    liner:[[.1,2.2,31,.13],[2.58,2.8,51,.10],[3.2,.3,156,.05],[5.06,.53,87,.09]],
    hotel:[[.23,.29,131,.08],[1.51,.13,103,.14],[3.23,.25,205,.08],[5.11,.41,115,.07]],
    gallery:[[.91,.56,207,.06],[1.12,.29,260,.06],[3.45,.49,185,.07],[4.8,.12,630,.035]]
  };
  const rendered=context.createBuffer(1,context.sampleRate*6,context.sampleRate);
  const buffer=rendered.getChannelData(0);
  for(const [offset,duration,pitch,loudness] of events[shape]) {
    const start=Math.floor(offset*context.sampleRate);
    const length=Math.floor(duration*context.sampleRate);
    for(let i=0;i<length;i++) {
      const t=i/context.sampleRate;
      const envelope=Math.sin(Math.PI*i/length)**2;
      const tone=Math.sin(2*Math.PI*pitch*t);
      const grain=shape==='fire'||shape==='rain'||shape==='wind'?.58:.14;
      buffer[start+i]+=loudness*envelope*(tone*(1-grain)+(Math.random()*2-1)*grain);
    }
  }
  const layer=context.createBufferSource();
  layer.buffer=rendered;layer.loop=true;layer.connect(environment);
  return layer;
}
function endScene() {
  if(!scene) return;
  for(const node of scene) {node.stop();node.disconnect();}
  scene=null;
}
export function setSoundscape(caseId) {
  if(room!==caseId) {room=caseId;endScene();}
  if(scene||!room||!allowed||!config.enabled||context?.state!=='running') return;
  const profile=profiles[room];
  if(!profile) return;
  const bed=context.createBufferSource(),filter=context.createBiquadFilter(),level=context.createGain();
  filter.type=profile.shape==='rain'?'highpass':profile.shape==='hall'?'bandpass':'lowpass';
  filter.frequency.value=profile.filter;
  bed.buffer=noise();bed.loop=true;level.gain.value=profile.noise;
  bed.connect(filter).connect(level).connect(environment);
  const tremolo=oscillator(profile.shape==='wind'?.16:profile.shape==='fire'?6.8:profile.shape==='rain'?3.2:.49,
    level.gain,profile.noise*.36);
  const harmony=profile.notes.map((note,index)=>oscillator(note,music,.22/(index+1),index===2?'triangle':'sine'));
  const pulse=oscillator(.075,harmony[2].level.gain,.04);
  scene=[bed,texture(profile.shape),tremolo.node,...harmony.map(tone=>tone.node),pulse.node];
  for(const node of scene) node.start();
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
    let buffer=decoded.get(part.key)?.buffer;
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
  if(action==='repeat') {track.index=0;track.offset=0;}
  void runPart();
}
export function stopAudio() {cancelPart();track=null;notify();}
export function clearRecordings() {stopAudio();decoded.clear();decodedBytes=0;}
