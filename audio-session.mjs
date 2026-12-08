// A room has one sound device (the host) and at most one audio tab on it.
let held='', pending='', release, epoch=0;
export function audioOwner() {return !!held;}
export function selectAudioRoom(key,onChange) {
  if(key===held||key===pending) return;
  epoch++;
  release?.();
  held=pending='';
  onChange();
  if(!key) return;
  if(key==='solo') {held=key;onChange();return;}
  const revision=epoch;
  pending=key;
  if(navigator.locks?.request) {
    navigator.locks.request('mm-sound-'+key, async ()=>{
      if(revision!==epoch) return;
      pending='';
      held=key;
      await new Promise(resolve=>{release=resolve;onChange();});
    }).catch(()=>{if(revision===epoch) pending='';});
    return;
  }
  // Platforms without Web Locks keep multiplayer silent. Transcripts are always available.
  pending='';
}
export function clearAudioRoom(onChange) {
  epoch++;
  release?.();
  release=undefined;
  held=pending='';
  onChange();
}
