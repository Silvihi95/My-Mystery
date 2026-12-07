let context, ambience, volume;
const getAudio=()=>context??=new AudioContext();
export async function activate() {try {await getAudio().resume();} catch {}}
export function audioSettings({enabled,level}) {
  if(!enabled) {
    if(volume) volume.gain.setTargetAtTime(0,context.currentTime,.25);
    globalThis.speechSynthesis?.cancel();
    return;
  }
  if(!context||context.state!=='running') return;
  if(!ambience) {
    const samples=context.createBuffer(1,context.sampleRate*5,context.sampleRate);
    const data=samples.getChannelData(0);
    let last=0;
    for(let i=0;i<data.length;i++) {last=(last+(Math.random()*2-1)*.025)/1.025;data[i]=last*4;}
    const source=context.createBufferSource();
    source.buffer=samples;
    source.loop=true;
    const wind=context.createBiquadFilter();
    wind.type='lowpass';wind.frequency.value=740;
    volume=context.createGain();
    volume.gain.value=0;
    source.connect(wind).connect(volume).connect(context.destination);
    for(const [freq,loudness] of [[55,.16],[82.4,.09],[110,.06]]) {
      const note=context.createOscillator(), gain=context.createGain();
      note.type='sine';note.frequency.value=freq;gain.gain.value=loudness;
      note.connect(gain).connect(volume);note.start();
    }
    source.start();
    ambience=source;
  }
  volume.gain.setTargetAtTime(level*.12,context.currentTime,.4);
}
export function chime(level,finale=false) {
  if(!context||context.state!=='running'||!level) return;
  const time=context.currentTime;
  const pitches=finale?[220,261.63,329.63,440]:[329.63,440];
  pitches.forEach((pitch,index)=>{
    const note=context.createOscillator(),gain=context.createGain();
    const at=time+index*.17;
    note.frequency.value=pitch;note.type='sine';
    gain.gain.setValueAtTime(.001,at);
    gain.gain.exponentialRampToValueAtTime(Math.max(.003,level*.13),at+.03);
    gain.gain.exponentialRampToValueAtTime(.001,at+.55);
    note.connect(gain).connect(context.destination);note.start(at);note.stop(at+.58);
  });
}
export function narrate(text,level) {
  if(!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance) return false;
  speechSynthesis.cancel();
  const speech=new SpeechSynthesisUtterance(text);
  speech.lang='de-DE';speech.rate=.88;speech.volume=level;
  const voices=speechSynthesis.getVoices();
  speech.voice=voices.find(v=>v.lang.startsWith('de')&&v.localService)||voices.find(v=>v.lang.startsWith('de'))||null;
  speechSynthesis.speak(speech);
  return true;
}
