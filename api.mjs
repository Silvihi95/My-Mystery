import {firebase} from './config.mjs';

export const refreshInterval=firebase?9000:3500;
let client;
const version='12.7.0';
const sdk=name=>import('https://www.gstatic.com/firebasejs/'+version+'/firebase-'+name+'.js');
async function firebaseClient() {
  const [base,authSdk,database]=await Promise.all([sdk('app'),sdk('auth'),sdk('database')]);
  const app=base.initializeApp(firebase.config);
  const auth=authSdk.getAuth(app);
  const db=database.getDatabase(app);
  if(firebase.emulators) {
    authSdk.connectAuthEmulator(auth,firebase.emulators.auth,{disableWarnings:true});
    const addr=new URL(firebase.emulators.database);
    database.connectDatabaseEmulator(db,addr.hostname,Number(addr.port));
  }
  await auth.authStateReady();
  if(!auth.currentUser) await authSdk.signInAnonymously(auth);
  let check;
  if(firebase.appCheckSiteKey) {
    const module=await sdk('app-check');
    const appCheck=module.initializeAppCheck(app,{provider:new module.ReCaptchaEnterpriseProvider(firebase.appCheckSiteKey),isTokenAutoRefreshEnabled:true});
    check=async()=> (await module.getToken(appCheck)).token;
  }
  return {
    url:firebase.functionUrl,
    token:()=>auth.currentUser.getIdToken(),
    check,
    watch:(code,listener)=>database.onValue(database.ref(db,'rooms/'+code+'/signal'),listener,()=>{})
  };
}
async function localToken() {
  let token=localStorage.getItem('mm-session');
  if(token) return token;
  const response=await fetch('./api/session',{method:'POST'});
  if(!response.ok) throw new Error('Der Spielserver ist derzeit nicht erreichbar.');
  ({token}=await response.json());
  localStorage.setItem('mm-session',token);
  return token;
}
function getClient() {
  client??=(firebase?firebaseClient():Promise.resolve({url:'./api/play',token:localToken})).catch(error=>{client=null;throw error;});
  return client;
}
async function sendRequest(body,signal) {
  const connection=await getClient();
  const token=await connection.token();
  const headers={'Content-Type':'application/json','Authorization':'Bearer '+token};
  if(connection.check) headers['X-Firebase-AppCheck']=await connection.check();
  return fetch(connection.url,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store',signal});
}
export async function requestRecording(body,signal) {
  const response=await sendRequest({action:'audio',...body},signal);
  if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/mpeg')) {
    throw new Error('Die Aufnahme ist zurzeit nicht verfügbar.');
  }
  return response.arrayBuffer();
}
export async function requestPhoto(body,signal) {
  const response=await sendRequest({action:'photo',...body},signal);
  if(!response.ok||!response.headers.get('content-type')?.startsWith('image/webp')) {
    throw new Error('Das Beweisfoto ist zurzeit nicht verfügbar.');
  }
  return response.blob();
}
export async function request(body) {
  const response=await sendRequest(body,AbortSignal.timeout(16000));
  let data;
  try {data=await response.json();}
  catch {throw new Error('Der Spielserver hat gerade keine Antwort gesendet.');}
  if(!response.ok) {
    const error=new Error(data.error||'Die Anfrage konnte nicht verarbeitet werden.');
    error.status=response.status;
    throw error;
  }
  return data;
}
export async function subscribe(code,onChange) {
  const connection=await getClient();
  return connection.watch?.(code,onChange)||(()=>{});
}
