import {evidenceSheet} from './documents.mjs';
import {guide} from './anleitung.mjs';
import {archive,archivedEdition,catalog,caseById,compatible} from './fallbibliothek.mjs';
export const e=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const icons={
  arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',chevron:'<path d="m9 18 6-6-6-6"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9m-4-12a4 4 0 0 1 0 7.8"/><circle cx="9" cy="7" r="4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',dinner:'<path d="M3 3v6a3 3 0 0 0 6 0V3M6 3v18m9-7V8a5 5 0 0 1 5-5v18"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.8 2.5L6 7l-2.6.1L2 10l1.7 2-0.1 2.4L2 16.4l1.5 2.6 2.6.1L8.3 21l.7 2h5l.8-2.5 2.1-1.6 2.6-.1 1.5-2.6-1.7-2 .1-2.4 1.6-2-1.5-2.6-2.6-.1L14.7 5 14 3z" transform="translate(1 0) scale(.92)"/>',
  book:'<path d="M3 4h6a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H3zm18 0h-6a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h6z"/>',
  screen:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  exit:'<path d="M10 17l5-5-5-5m5 5H3m9-9h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6"/>',
  pin:'<path d="M16 3 8 11l-4 1 8 8 1-4 8-8zm-9 14-4 4"/>',sound:'<path d="M3 9h4l5-4v14l-5-4H3zm13 0a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',pause:'<path d="M9 5v14m6-14v14"/>',play:'<path d="m7 4 14 8-14 8z"/>',
  check:'<path d="m4 12 5 5L20 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',refresh:'<path d="M20 6v5h-5m4-2a8 8 0 1 0 1 7"/>',
  file:'<path d="M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6"/>',message:'<path d="M4 5h16v12H9l-5 4zm4 5h8"/>',
  bolt:'<path d="m13 2-8 12h6l-1 8 9-12h-6z"/>',down:'<path d="m6 9 6 6 6-6"/>'
};
export const icon=(name,size=18)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||'')+'</svg>';
export const modes={
  solo:{label:'Solo-Ermittlung',sub:'Ohne Zeitlimit',players:'1 Person',icon:'search'},
  investigation:{label:'Gemeinsame Ermittlung',sub:'Kooperative Ermittlungen',players:'2–7 Spieler',time:'30–90 Min.',min:2,max:7,icon:'search'},
  dinner:{label:'Krimidinner',sub:'Rollen spielen',players:'8–20 Spieler',time:'90–120 Min.',min:8,max:20,icon:'dinner'}
};
const modeOrder=['investigation','dinner'];
export function duration(mode,n,id='snow') {
  if(id==='snow') return mode==='investigation'?35+(n-2)*9:90+Math.round((n-8)*2.5);
  const [min,max]=caseById(id)[mode];
  const fraction=mode==='investigation'?(n-2)/5:(n-8)/12;
  return Math.round((min+(max-min)*(.2+.65*fraction))/5)*5;
}
const range=([min,max])=>min+'–'+max+' Min.';
const theme=id=>{
  const c=caseById(id);
  return 'style="--case-accent:'+e(c.accent)+';--case-image:url(./'+e(c.scene)+')"';
};
const brand=()=>'<button class="brand" data-action="home" aria-label="My-Mystery Startseite"><img src="./assets/mark.png" alt="" width="31" height="34"><span>My<span class="brand-dash">-</span>Mystery</span></button>';
const button=(text,action,style='ghost',glyph='',attrs='')=>'<button class="btn '+style+'" data-action="'+action+'" '+attrs+'>'+ (glyph?icon(glyph):'') +'<span>'+text+'</span>'+(style==='choice'?icon('arrow',17):'')+'</button>';
const tag=(glyph,text)=>'<span class="tag">'+icon(glyph,16)+e(text)+'</span>';
const av=(person,role)=>role?.avatar?'<img class="avatar portrait" src="./'+e(role.avatar)+'" alt="">':'<span class="avatar avatar-'+(person.avatar??0)+'" aria-hidden="true">'+e(person.name.trim().slice(0,1).toLocaleUpperCase('de'))+'</span>';
const attr=(key,value)=>'data-'+key+'="'+e(value)+'"';
export function header(state) {
  return '<header class="topbar"><div class="top-inner">'+brand()+
  (state?'<nav aria-label="Spielraum"><span class="room-crumb">'+e(modes[state.mode].label)+' <span> / </span> '+e(state.code)+'</span></nav>':
    '<nav aria-label="Hauptnavigation"><button class="nav-link" data-action="home" aria-current="page">Startseite</button><button class="nav-link" data-action="guide">Spielanleitung</button></nav>')+
  '<div class="top-actions"><button class="icon-btn" data-action="settings" aria-label="Einstellungen" title="Einstellungen">'+icon('gear',19)+'</button>'+
  (state?'<button class="icon-btn" data-action="leave" aria-label="Zur Startseite" title="Raumansicht verlassen">'+icon('exit',19)+'</button>':button('Raum beitreten','join','top-join',''))+'</div></div></header>';
}
const footer=()=>'<footer class="footer"><div class="wrap footer-inner"><span>My-Mystery <span class="footer-dot">·</span> Version 4.1.1 · Story &amp; Atmosphere</span><button class="text-btn" data-action="guide">Spielanleitung</button><span>Kriminalfälle für 1–20 Personen</span></div></footer>';
const optionsFor=(values,selected)=>values.map(([value,name])=>'<option value="'+e(value)+'" '+(String(selected)===String(value)&&value!==''?'selected':'')+'>'+e(name)+'</option>').join('');
function filterSelect(name,label,options,filters) {
  return '<label class="field"><span>'+label+'</span><select name="'+name+'" data-filter="'+name+'">'+optionsFor(options,filters[name])+'</select></label>';
}
export function home(session,filters={},soloRecent={},rooms={},completed={}) {
  const results=catalog.filter(c=>compatible(c,filters));
  const categories=[...new Set(catalog.map(c=>c.category))];
  const difficulties=Array.from(new Set(catalog.map(c=>c.difficulty))).map(value=>[value,value]);
  return header()+`<main id="main">
    <section class="hero library-hero" aria-labelledby="case-title"><div class="hero-photo"></div><div class="hero-snow"></div>
      <div class="wrap hero-inner"><div class="hero-copy">
        <p class="eyebrow"><span></span> MY-MYSTERY · FALLBIBLIOTHEK</p>
        <h1 id="case-title">Jeder hat ein <em>Geheimnis.</em></h1>
        <p class="hero-slogan">Wem kannst du vertrauen?</p>
        <p class="hero-description">Ermittle allein, sucht gemeinsam nach Spuren oder schlüpft beim Krimidinner in eure Rollen. Zwölf Fälle in drei Spielmodi.</p>
        <div class="hero-actions"><a class="btn primary" href="#faelle">${icon('folder')} Fälle entdecken</a>${button('Raum beitreten','join','glass','arrow')}</div>
        ${session?'<button class="resume-link" data-action="resume-room">'+icon('refresh',15)+' Gespeichertes Spiel fortsetzen</button>':''}
      </div></div>
      <div class="location"><span></span> BERGHÜTTE WEISSGRAT · FALL 01</div>
    </section>
    <section class="wrap modes case-library" id="faelle" aria-labelledby="modes-title">
      <div class="section-top"><div><p class="eyebrow subtle"><span></span> DIE FALLAKTEN</p><h2 id="modes-title">Wähle einen Fall</h2></div><p>Für 1 Person, 2–7 Personen oder 8–20 Personen.</p></div>
      <div class="library-filters" aria-label="Fallbibliothek filtern">
        ${filterSelect('category','Fallart',[['','Alle Fallarten'],...categories.map(type=>[type,type])],filters)}
        ${filterSelect('difficulty','Schwierigkeit',[['','Alle Schwierigkeitsgrade'],...difficulties],filters)}
        ${filterSelect('players','Spieleranzahl',[['','Jede Gruppengröße'],...Array.from({length:20},(_,i)=>[i+1,i===0?'1 Person':i+1+' Personen'])],filters)}
        ${filterSelect('mode','Spielmodus',[['','Alle Spielmodi'],...['solo',...modeOrder].map(m=>[m,modes[m].label])],filters)}
        ${filterSelect('time','Spielzeit',[['','Alle Spielzeiten'],['short','Bis 75 Min.'],['medium','76–120 Min.'],['long','Über 120 Min.']],filters)}
      </div>
      <div class="library-results"><p role="status">${results.length} ${results.length===1?'Fall':'Fälle'}</p>${Object.values(filters).some(Boolean)?'<button class="text-btn" data-action="reset-filters">Filter zurücksetzen</button>':''}</div>
      ${results.length?'<div class="case-grid">'+results.map((c,index)=>`<article class="library-card" ${theme(c.id)}>
        <div class="library-art"><img src="./${e(c.cover)}" alt="" width="900" height="600" loading="${index<6?'eager':'lazy'}" decoding="async"><span class="case-no">Fall ${e(c.number)}${c.fresh?' · Neu':''}</span></div>
        <div class="library-card-content"><p class="eyebrow subtle">${e(c.place)}</p><h3>${e(c.title)}</h3>
        <div class="tags">${tag('bolt',c.difficulty)}${tag('folder',c.category)}${['solo',...modeOrder].every(mode=>completed[c.id+':'+mode])?tag('check','Fall abgeschlossen'):''}</div><p class="case-description">${e(c.description)}</p>
        <div class="case-modes"><p><span>${icon('search',15)}Solo-Ermittlung</span><small>1 Person · ca. ${range(c.solo)} · Ohne Zeitlimit${completed[c.id+':solo']?' · Abgeschlossen':''}</small></p>${modeOrder.map(mode=>'<p><span>'+icon(modes[mode].icon,15)+e(modes[mode].label)+'</span><small>'+e(modes[mode].min+'–'+modes[mode].max+' Pers. · '+range(c[mode]))+(completed[c.id+':'+mode]?' · Abgeschlossen':'')+'</small></p>').join('')}</div>
        ${compatible(c,{...filters,mode:'solo'})&&(!filters.mode||filters.mode==='solo')?
          button(soloRecent[c.id]?'Solo fortsetzen':'Solo ermitteln','solo-open','ghost','search','data-id="'+e(c.id)+'"'):''}
        ${modeOrder.filter(mode=>rooms[c.id+':'+mode]&&(!filters.mode||filters.mode===mode)&&compatible(c,{...filters,mode})).map(mode=>
          button(modes[mode].label+' öffnen','resume-case','ghost','refresh',attr('slot',c.id+':'+mode))).join('')}
        ${filters.mode!=='solo'&&Number(filters.players)!==1?button('Fall auswählen','create','choice','','data-case="'+e(c.id)+'" aria-label="'+e(c.title)+' auswählen"'):''}
        </div></article>`).join('')+'</div>':'<div class="panel"><p>Zu diesen Filtern gibt es keinen Fall.</p>'+button('Filter zurücksetzen','reset-filters','ghost','refresh')+'</div>'}
    </section>
    <details class="wrap"><summary>Frühere Fallfassungen</summary><div class="content-stack">
      ${archive.map(c=>'<div class="panel"><h3>'+e(c.title)+'</h3>'+
        button(soloRecent[c.id]?'Solo fortsetzen':'Solo-Spielstand öffnen','solo-open','ghost','search',attr('id',c.id))+
        modeOrder.filter(mode=>rooms[c.id+':'+mode]).map(mode=>
          button(modes[mode].label+' öffnen','resume-case','ghost','refresh',attr('slot',c.id+':'+mode))).join('')+'</div>').join('')}
    </div></details>
    <section class="wrap bottom-guide"><div>${icon('book',22)}<span>Zum ersten Mal bei My-Mystery?</span></div>${button('Spielanleitung lesen','guide','ghost','arrow')}</section>
  </main>`+footer();
}
export function guideView() {
  return header()+'<main id="main" class="wrap guide"><p class="eyebrow"><span></span> MY-MYSTERY</p><h1>Spielanleitung</h1><p class="lede">Von der Fallauswahl bis zur Auflösung.</p><a class="btn primary" href="./Spielanleitung.pdf" download>'+icon('file')+' Anleitung als PDF</a>'+
  guide.map(([title,text])=>'<section><h2>'+e(title)+'</h2>'+text.map(p=>'<p>'+e(p)+'</p>').join('')+'</section>').join('')+'</main>'+footer();
}
export function dialogFrame(title,sub,content) {
  return '<div class="dialog-body"><button class="icon-btn dialog-close" data-action="close" aria-label="Schließen">'+icon('close')+'</button><p class="eyebrow"><span></span> MY-MYSTERY</p><h2 id="modal-title">'+title+'</h2>'+(sub?'<p class="muted">'+sub+'</p>':'')+content+'</div>';
}
const field=(label,content)=>'<label class="field"><span>'+label+'</span>'+content+'</label>';
const opts=(min,max,current)=>Array.from({length:max-min+1},(_,n)=>'<option '+(n+min===current?'selected ':'')+'value="'+(n+min)+'">'+(n+min)+'</option>').join('');
const avatars=()=>'<fieldset class="avatar-picker"><legend>Avatarfarbe</legend>'+['Bordeaux','Gold','Salbei','Schiefer','Flieder','Sand'].map((name,i)=>'<label class="avatar-'+i+'" title="'+name+'"><input type="radio" name="avatar" value="'+i+'" aria-label="'+name+'" '+(i===0?'checked':'')+'><span></span></label>').join('')+'</fieldset>';
export function createDialog(id,mode,previous={}) {
  mode=modeOrder.includes(mode)?mode:'investigation';
  const c=caseById(id), [min,max]=c[mode];
  const m=modes[mode], n=previous.size>=m.min&&previous.size<=m.max?previous.size:m.min;
  return dialogFrame('Spielraum erstellen',e(c.title)+' · '+e(c.place),
    '<form data-form="create"><div class="mode-select" role="group" aria-label="Spielmodus">'+modeOrder.map(key=>'<button type="button" class="'+(mode===key?'on':'')+'" data-action="switch-mode" '+attr('mode',key)+' aria-pressed="'+(mode===key)+'">'+icon(modes[key].icon)+e(modes[key].label)+'</button>').join('')+'</div>'+
    '<input type="hidden" name="caseId" value="'+e(c.id)+'"><input type="hidden" name="mode" value="'+mode+'"><div class="form-grid">'+field('Spieleranzahl','<select name="size">'+opts(m.min,m.max,n)+'</select>')+
    field('Spieldauer (Minuten)','<input name="minutes" type="number" min="'+min+'" max="'+max+'" value="'+duration(mode,n,c.id)+'" required>')+'</div>'+
    field('Dein Name','<input name="name" maxlength="25" autocomplete="nickname" value="'+e(previous.name)+'" placeholder="z. B. Alex" required>')+avatars()+
    '<details><summary>Weitere Einstellungen</summary><div class="advanced">'+field('Termin (optional)','<input name="event" type="datetime-local">')+
    '<label class="check"><input name="participate" type="checkbox" checked> Ich spiele mit</label><label class="check"><input name="auto" type="checkbox" checked> Kapitel nach Ablauf der Zeit wechseln</label><label class="check"><input name="readyAdvance" type="checkbox"> Kapitel auch bei Zustimmung aller wechseln</label><label class="check"><input name="closed" type="checkbox" checked> Raumsperre beim Start aktivieren</label></div></details>'+
    '<p class="form-error" aria-live="polite"></p><button class="btn primary wide" type="submit">'+icon('plus')+' Raum erstellen</button></form>');
}
export function joinDialog(code='',invitation=null) {
  const personal=invitation?.role;
  const event=invitation?.eventAt?new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeStyle:'short'}).format(invitation.eventAt):'';
  return dialogFrame(invitation?'Deine Einladung':'Raum beitreten',invitation?e(invitation.title||caseById(invitation.caseId).title)+' · '+e(modes[invitation.mode].label):'Gib den Raumcode ein, den dir deine Gruppe geschickt hat.',
    (invitation?'<div class="invitation">'+(event?'<p>'+icon('clock')+e(event)+'</p>':'')+(personal?'<div class="invite-role">'+av({name:personal.name},personal)+'<div><strong>'+e(personal.name)+'</strong><p>'+e(personal.job)+' · '+e(personal.description)+'</p><p><strong>Kostüm</strong> '+e(personal.costume)+'</p></div></div>':'')+'</div>':'')+
    '<form data-form="join">'+field('Raumcode','<input class="code-field" name="code" maxlength="6" minlength="6" autocapitalize="characters" spellcheck="false" value="'+e(code)+'" placeholder="ABC234" '+(invitation?'readonly ':'')+'required>')+
    field('Dein Name','<input name="name" maxlength="25" autocomplete="nickname" value="'+e(invitation?.name)+'" placeholder="z. B. Alex" required>')+avatars()+
    '<p class="form-error" aria-live="polite"></p><button type="submit" class="btn primary wide">'+icon('arrow')+' Beitreten</button></form>');
}
export function settingsDialog(config) {
  return dialogFrame('Einstellungen','Audio, Darstellung und Installation',
    '<form data-form="settings"><label class="check"><input name="sound" type="checkbox" '+(config.enabled?'checked':'')+'> Audio einschalten</label>'+
    field('Stimmen','<input type="range" min="0" max="1" step=".05" name="voice" value="'+e(config.voice)+'">')+
    field('Musik','<input type="range" min="0" max="1" step=".05" name="music" value="'+e(config.music)+'">')+
    field('Umgebungsgeräusche','<input type="range" min="0" max="1" step=".05" name="environment" value="'+e(config.environment)+'">')+
    '<label class="check"><input name="narration" type="checkbox" '+(config.narration?'checked':'')+'> Kurze freigegebene Passagen automatisch abspielen</label>'+
    '<p class="muted">Im Mehrspielermodus ist nur das Gerät der Spielleitung hörbar. Die vertonten Akten werden bei Bedarf vom Spielserver geladen.</p>'+
    '<label class="check"><input name="reduced" type="checkbox" '+(config.reduced?'checked':'')+'> Animationen reduzieren</label>'+
    '<p class="form-error" aria-live="polite"></p><button type="submit" class="btn primary wide">Speichern</button></form><hr><p class="muted">Auf iOS kannst du My-Mystery über das Safari-Menü zum Home-Bildschirm hinzufügen.</p>'+
    button('Web-App installieren','install','ghost','plus'));
}
export function inviteDialog(state) {
  const all=state.manage?.invites||[];
  const available=state.cards.filter(r=>!all.some(i=>i.role===r.id));
  const options=state.mode==='dinner'?field('Rolle (öffentliche Auswahl)','<select name="role"><option value="">Bei Spielbeginn</option><option value="random">Jetzt zufällig zuweisen</option>'+available.map(r=>'<option value="'+e(r.id)+'">'+e(r.name)+' · '+e(r.job)+'</option>').join('')+'</select>'):'';
  return dialogFrame('Spieler einladen',e(state.title)+' · '+e(state.place),
    '<form data-form="invite">'+field('Name','<input name="name" required maxlength="25" autocomplete="off">')+options+'<p class="form-error" aria-live="polite"></p><button class="btn primary wide" type="submit">'+icon('plus')+' Einladung erstellen</button></form>'+
    (all.length?'<hr><ul class="plain invites">'+all.map(i=>'<li><span>'+e(i.name)+' <small>'+ (i.claimed?'Eingelöst':'Ein Platz reserviert') +'</small></span><div>'+button('Teilen','share-invite','compact','','data-key="'+e(i.key)+'"')+(i.claimed?'':button('Widerrufen','revokeInvite','compact','','data-key="'+e(i.key)+'"'))+'</div></li>').join('')+'</ul>':''));
}
const cardHeading=(label,title,desc='')=>'<div class="panel-heading"><p class="eyebrow subtle">'+label+'</p><h2>'+title+'</h2>'+(desc?'<p class="muted">'+desc+'</p>':'')+'</div>';
export function lobby(state) {
  const m=modes[state.mode], me=state.players.find(p=>p.uid===state.uid);
  const allReady=state.players.length===state.size&&state.players.every(p=>p.ready);
  const canStart=allReady&&(!state.eventAt||state.now>=state.eventAt);
  const edition=archivedEdition(state.caseId);
  return header(state)+'<main id="main" class="wrap game-shell" '+attr('case',state.caseId)+' '+theme(state.caseId)+'><section class="case-banner"><div><p class="eyebrow"><span></span> SPIELLOBBY</p><h1>'+e(state.title)+'</h1><div class="tags">'+tag(m.icon,m.label)+tag('users',state.size+' Plätze')+tag('clock',state.minutes+' Min.')+(edition?tag('folder',edition):'')+'</div></div><div class="banner-status">'+(state.eventAt?'<span>Termin · '+e(new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short'}).format(state.eventAt))+'</span>':'')+'</div></section>'+
  '<div class="lobby-grid"><section class="panel">'+cardHeading('ZUGANG','Raumcode','Öffnet My-Mystery auf euren Smartphones und tretet diesem Raum bei.')+
  '<div class="join-info"><strong class="big-code">'+e(state.code)+'</strong><canvas id="qr" aria-label="QR-Code zum Raumbeitritt" width="116" height="116"></canvas></div><div class="row">'+button('Link teilen','share-room','ghost','arrow')+(state.host?button('Spieler einladen','invite-dialog','ghost','plus'):'')+'</div></section>'+
  '<section class="panel">'+cardHeading('TEILNEHMER','Die Runde',state.players.length+' von '+state.size+' Plätzen belegt')+
  '<ul class="plain roster">'+state.players.map(p=>'<li>'+av(p)+'<div><strong>'+e(p.name)+'</strong><small><span class="presence '+(p.online?'online':'')+'"></span>'+ (p.online?'Online':'Offline')+(p.uid===state.uid?' · Du':'')+'</small></div><span class="ready-state '+(p.ready?'yes':'')+'">'+(p.ready?'Bereit':'Wartet')+'</span>'+
    (state.host&&p.uid!==state.uid?'<button class="icon-btn" data-action="remove" '+attr('target',p.uid)+' aria-label="'+e(p.name)+' entfernen">'+icon('close',17)+'</button>':'')+'</li>').join('')+'</ul>'+
  '<div class="row">'+(me?button(me.ready?'Bereitschaft zurücknehmen':'Ich bin bereit','ready',me.ready?'ghost':'primary','check'):'')+
  (state.host?button('Spiel starten','start','primary','play',canStart?'':'disabled'):'')+'</div>'+(state.host&&!allReady?'<p class="micro">Das Spiel kann starten, sobald alle Plätze besetzt sind und alle bereit sind.</p>':state.host&&!canStart?'<p class="micro">Die Rollen werden zum geplanten Termin freigeschaltet.</p>':'')+'</section></div>'+
  (state.host?'<section class="panel utility"><div><h2>Raumverwaltung</h2><p class="muted">Der Spielbildschirm hat keinen eigenen Spielerplatz.</p></div><div class="row">'+button('Bildschirm-Link','share-screen','ghost','screen')+button(state.screen?'Vollbild':'Öffentliche Ansicht',state.screen?'fullscreen':'toggle-screen','ghost','screen')+button('Raum löschen','delete-dialog','danger')+'</div></section>':'')+'</main>'+footer();
}
const phases=['Einführung','Das Verbrechen','Die ersten Widersprüche','Hinter der Fassade','Die Wahrheit rückt näher','Abstimmung','Auflösung'];
const panel=(label,title,body,desc='')=>'<section class="panel">'+cardHeading(label,title,desc)+body+'</section>';
const tm=(date)=>new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'}).format(date);
const groups={Plan:'plan',Brief:'paper',Vertrag:'paper',Fotoprotokoll:'photo',Funkprotokoll:'radio',Videojournal:'radio',Register:'register',Quittung:'register',Notiz:'paper',Gedächtnisnotiz:'paper'};
export const findEvidence=(state,id)=>state.evidence?.find(x=>x.id===id)||[state.me?.role?.evidence,...(state.me?.messages||[]).map(x=>x.evidence)].find(x=>x?.id===id);
export function audioEvidence(item,hear=true) {
  if(!item.audio) return '';
  const {kind,timestamp,parts}=item.audio;
  return '<section class="audio-evidence"><h3>'+e(kind)+'</h3><p class="muted">Aktenzeit '+e(timestamp)+'</p>'+
    (hear?button('Aufnahme anhören','listen-evidence','ghost','sound',attr('id',item.id)):'')+
    '<details><summary>Transkript und Geräuschbeschreibung</summary><ol>'+parts.map(part=>
      '<li>'+(part.caption?e(part.caption):'<strong>'+e(part.voice==='dispatch'?'Archivansage':'Aufnahme')+
      '</strong><br>'+e(part.text+(part.includeEvidence?' '+item.text:'')))+'</li>').join('')+'</ol></details></section>';
}
export function textParagraphs(text) {
  return text?text.split('\n\n').map(paragraph=>'<p>'+e(paragraph)+'</p>').join(''):'';
}
export function audioTranscript(text) {
  return text?'<details><summary>Hörspieltext lesen</summary>'+textParagraphs(text)+'</details>':'';
}
export function audioLine(label,type,person='',question='') {
  return button(label,type,'ghost','sound',attr('suspect',person)+' '+attr('question',question));
}
export function interviewPanel(suspect,scenes=[],hear=true,canTake=hear) {
  const available=scenes.filter(scene=>canTake||scene.ready);
  const primary=available.at(-1);
  if(!primary) return '';
  const renderScene=(scene,isPrimary)=>{
    const label=isPrimary?'Befragung anhören':'Kapitel '+scene.phase+' anhören';
    const control=hear?button(label,'listen-interview','ghost','sound',
      attr('suspect',suspect.id)+' '+attr('phase',scene.phase)):'';
    const transcript=scene.ready?'<details class="interview-transcript"><summary>Gesprächstranskript</summary><ol>'+
      scene.transcript.map(turn=>'<li><p><strong>Ermittlung</strong> '+e(turn.question)+
        '</p><p><strong>'+e(suspect.name)+'</strong> '+e(turn.answer)+'</p></li>').join('')+
      '</ol></details>':'';
    return '<div class="interview-scene" data-scene-phase="'+scene.phase+'"><p class="micro">Kapitel '+scene.phase+' · '+scene.count+
      ' Fragen</p>'+control+transcript+'</div>';
  };
  return renderScene(primary,true)+(available.length>1?'<details><summary>Frühere Befragungen</summary>'+
    available.slice(0,-1).reverse().map(scene=>renderScene(scene,false)).join('')+'</details>':'');
}
export function visualEvidence(item,caseId) {
  return '<div class="case-document">'+evidenceSheet(item,e,{place:caseById(caseId)?.place})+'</div>';
}
const documentControls=()=>'<button class="btn ghost" data-action="zoom-out" aria-label="Verkleinern">−</button>'+
  '<button class="btn ghost" data-action="zoom-in" aria-label="Vergrößern">+</button>'+
  button('Vollbild','evidence-full','ghost','screen');
function relatedDocuments(item,known,action) {
  const nearby=known.filter(record=>record.id!==item.id&&record.source===item.source&&record.kind===item.kind)
    .sort((left,right)=>left.time.localeCompare(right.time)).slice(0,6);
  if(!nearby.length) return '';
  return '<details class="document-related"><summary>Weitere Unterlagen derselben Quelle</summary><ul>'+
    nearby.map(record=>'<li>'+button(record.title,action,'ghost','folder',attr('id',record.id))+
      ' <span>'+e(record.time)+'</span></li>').join('')+'</ul></details>';
}
export function soloEvidenceDialog(item,known,caseId) {
  return dialogFrame(e(item.title),e(item.kind+' · '+item.source),
    evidenceSheet(item,e,{id:'evidence-doc',place:caseById(caseId)?.place})+audioEvidence(item)+
    relatedDocuments(item,known,'document-solo')+'<div class="row">'+documentControls()+'</div>');
}
function optionalHints(chapter) {
  return '<details class="audio-evidence"><summary>Optionale Ermittlungshinweise</summary>'+
    '<details><summary>Beobachtungen ordnen</summary><p>Trennt direkt Gesehenes von Behauptungen, die jemand weitererzählt hat.</p></details>'+
    '<details><summary>Quellen vergleichen</summary><p>Legt Anschlüsse, Uhrzeiten und Beobachtungsorte nebeneinander. Achtet darauf, ob zwei Angaben aus derselben Quelle stammen.</p></details>'+
    '<details><summary>Prüfauftrag des Kapitels</summary><p>'+e(chapter.prompt)+'</p></details></details>';
}
export function evidenceDialog(state,id) {
  const item=findEvidence(state,id);
  if(!item) return '';
  const published=state.evidence.some(x=>x.id===item.id);
  return dialogFrame(e(item.title),e(item.kind+' · '+item.source),
    evidenceSheet(item,e,{id:'evidence-doc',place:state.place})+audioEvidence(item,state.host&&!state.screen)+
    relatedDocuments(item,state.evidence,'evidence')+'<div class="row">'+documentControls()+
    (!state.screen&&state.uid&&published&&state.phase<6?button(state.pinned.includes(id)?'Markierung lösen':'Markieren','pin','ghost','pin',attr('id',id)):'')+
    (!published&&state.me?.role?.evidence?.id===id&&state.phase<6?button('Mit der Gruppe teilen','publish','ghost','arrow',attr('id',id)):'')+'</div>');
}
function evidenceTile(item,state) {
  return '<button class="evidence-card '+(groups[item.kind]||'report')+'" data-action="evidence" '+attr('id',item.id)+'><span class="paper-icon">'+icon('file',19)+'</span><span class="evidence-text"><small>'+e(item.kind)+' · '+e(item.time)+'</small><strong>'+e(item.title)+'</strong><span>'+e(item.source)+'</span></span>'+
  (state.pinned.includes(item.id)?'<span aria-label="Markiert">'+icon('pin',16)+'</span>':item.phase===state.phase?'<span class="new-label">Neu</span>':'')+'</button>';
}
function wall(state) {
  const options=state.evidence.map(item=>'<option value="'+e(item.id)+'">'+e(item.title)+'</option>').join('');
  const cards=state.cards.map(role=>'<article class="suspect-card">'+av({name:role.name},role)+'<div><strong>'+e(role.name)+'</strong><span>'+e(role.job)+'</span><p>'+e(role.description)+'</p></div></article>').join('');
  return '<div class="content-stack">'+panel('ERMITTLUNGSWAND','Öffentliche Beweise',state.evidence.length?'<div class="evidence-grid">'+state.evidence.map(item=>evidenceTile(item,state)).join('')+'</div>':'<p class="muted">Die ersten Beweise erscheinen in Kapitel 1.</p>','Beweise erscheinen nach Uhrzeit. Markierungen sind für die ganze Gruppe sichtbar.')+
   panel('ZEITSTRAHL','Ereignisse und Verbindungen',state.evidence.length?'<ol class="timeline">'+state.evidence.map(x=>'<li><time>'+e(x.time)+'</time><button class="text-btn" data-action="evidence" '+attr('id',x.id)+'>'+e(x.title)+'</button></li>').join('')+'</ol>'+
   (state.links.length?'<ul class="plain connections">'+state.links.map(link=>'<li><div><strong>'+e(findEvidence(state,link.from)?.title)+' · '+e(findEvidence(state,link.to)?.title)+'</strong><p>'+e(link.text)+'</p></div>'+(!state.screen&&state.uid&&state.phase<6?button('Entfernen','unlink','compact','',attr('from',link.from)+' '+attr('to',link.to)):'')+'</li>').join('')+'</ul>':'')+
   (!state.screen&&state.uid&&state.evidence.length>=2&&state.phase<6?'<form data-form="link" class="inset"><div class="form-grid">'+field('Erster Beweis','<select name="from">'+options+'</select>')+field('Zweiter Beweis','<select name="to">'+options+'</select>')+'</div>'+field('Was verbindet sie?','<input name="text" maxlength="120" required>')+'<p class="form-error" aria-live="polite"></p><button class="btn ghost" type="submit">'+icon('plus')+' Verbindung eintragen</button></form>':''):'<p class="muted">Der Zeitstrahl füllt sich mit den ersten Beweisen.</p>')+
   panel('PERSONEN',state.mode==='dinner'?'Besetzte Rollen':'Virtuelle Verdächtige','<div class="suspect-grid">'+cards+'</div>')+'</div>';
}
function interviews(state) {
  return panel('VERHÖRE','Virtuelle Verdächtige',
    '<div class="interview-grid">'+state.cards.map(card=>{
      const entry=state.interviews.find(x=>x.id===card.id);
      const questions=entry?.questions??[];
      return '<article class="interview">'+av({name:card.name},card)+'<h3>'+e(card.name)+'</h3><p class="muted">'+e(card.job)+'</p><p>'+e(card.personality)+'</p>'+
      interviewPanel(card,entry?.scenes,state.host&&!state.screen,state.host&&!state.screen&&!!state.uid)+
      (questions.length?questions.map(q=>q.answer?'<div class="response"><strong>'+e(q.question)+'</strong><p>„'+e(q.answer)+'“</p>'+(state.host&&!state.screen?audioLine('Antwort anhören','listen-answer',card.id,q.id):'')+'</div>':button(e(q.question),'ask','question','message',attr('suspect',card.id)+' '+attr('question',q.id))).join(''):'<p class="micro">Die erste Befragung ist in Kapitel 1 möglich.</p>')+'</article>';
    }).join('')+'</div>','Antworten gehen in die gemeinsame Akte. Einige Anschlussfragen setzen ein erstes Gespräch voraus.');
}
function investigationTasks(state) {
  const task=state.me?.task, puzzle=state.puzzle;
  const puzzleBody=puzzle?(puzzle.solved?'<p class="success">'+icon('check')+' Reihenfolge bestätigt.</p>':'<p>'+e(puzzle.prompt)+'</p><form data-form="puzzle" class="stack">'+
    puzzle.items.map((item,i)=>field('Position '+(i+1),'<select name="item" required><option value="">Bitte auswählen</option>'+puzzle.items.map(v=>'<option value="'+e(v.id)+'">'+e(v.text)+'</option>').join('')+'</select>')).join('')+
    '<p class="form-error" aria-live="polite"></p><button class="btn primary" type="submit">Reihenfolge prüfen</button></form>'):'<p class="muted">Das Teamrätsel erscheint in Kapitel '+e(state.puzzlePhase)+'.</p>';
  const personal=task?(task.done?'<p class="success">'+icon('check')+' Aufgabe erledigt.</p>':
    '<p>'+e(task.prompt)+'</p>'+(task.open?'<form data-form="task">'+field('Deine Folgerung','<select name="choice" required><option value="">Bitte auswählen</option>'+task.choices.map((choice,i)=>'<option value="'+i+'">'+e(choice)+'</option>').join('')+'</select>')+'<p class="form-error" aria-live="polite"></p><button class="btn primary" type="submit">Folgerung prüfen</button></form>':'<p class="micro">Der benötigte Hinweis erscheint in einem späteren Kapitel.</p>')):'';
  return '<div class="lobby-grid">'+panel('GEMEINSAM',puzzle?.title||'Teamrätsel',puzzleBody)+(task?panel('PERSÖNLICH',e(task.title),personal):'')+'</div>';
}
function roleView(state) {
  const role=state.me.role;
  const fields=[['Öffentliche Vita',role.description],['Persönlichkeit',role.personality],['Privater Hintergrund',role.privateStory],['Verbindung zum Opfer',role.relation],['Beziehungen',role.relationships],['Dein Geheimnis',role.secret],['Dein Motiv',role.motive],['Dein Alibi',role.alibi],['Kostüm',role.costume],['Darstellung',role.acting]];
  return '<div class="content-stack">'+panel('NUR FÜR DICH',e(role.name),'<div class="role-title">'+av({name:role.name},role)+'<p>'+e(role.job)+' · '+e(role.age)+' Jahre</p></div><div class="dossier">'+fields.map(([name,value])=>'<div><h3>'+e(name)+'</h3><p>'+e(value)+'</p></div>').join('')+'</div>')+
   panel('KAPITELAKTE','Hinweise und Missionen','<ul class="plain dossier-list">'+role.tips.map(t=>'<li><strong>'+e(phases[t.phase])+'</strong><p>'+e(t.text)+'</p></li>').join('')+'</ul>'+
   (role.evidence?'<div class="private-evidence">'+evidenceTile(role.evidence,state)+'</div>':'')+
   (role.missions.length?'<ul class="plain dossier-list">'+role.missions.map(m=>'<li><label class="check"><input type="checkbox" data-action="mission" '+attr('id',m.id)+' '+(m.done?'checked ':'')+(state.phase===6?'disabled':'')+'>'+e(m.text)+'</label></li>').join('')+'</ul>':'<p class="muted">Deine erste Nebenmission erscheint in Kapitel 1.</p>'))+'</div>';
}
function messages(state) {
  const people=Object.fromEntries(state.players.map(p=>[p.uid,p.name]));
  const item=state.me.role.evidence;
  return panel('PRIVAT','Nachrichten',
    (state.me.dispatch?'<div class="callout"><strong>Spielleitung</strong><p>'+e(state.me.dispatch)+'</p></div>':'')+
    '<ul class="plain messages">'+(state.me.messages||[]).map(m=>'<li><div><strong>'+e(m.from===state.uid?'An '+people[m.to]:'Von '+people[m.from])+'</strong> <time>'+tm(m.at)+'</time></div><p>'+e(m.text)+'</p>'+
    (m.evidence?button(e(m.evidence.title),'evidence','compact','file',attr('id',m.evidence.id)):'')+'</li>').join('')+'</ul>'+
    (state.phase>=2&&state.phase<6?'<form data-form="message">'+field('Empfänger','<select name="target" required><option value="">Wählen</option>'+state.players.filter(p=>p.uid!==state.uid).map(p=>'<option value="'+e(p.uid)+'">'+e(p.name)+'</option>').join('')+'</select>')+
    field('Nachricht','<textarea name="text" maxlength="400" rows="3" required></textarea>')+(item?'<label class="check"><input type="checkbox" name="attachment" value="'+e(item.id)+'"> Meinen privaten Hinweis anhängen</label>':'')+
    '<p class="form-error" aria-live="polite"></p><button class="btn primary" type="submit">'+icon('message')+' Senden</button></form>':state.phase<2?'<p class="muted">Der Nachrichtenkanal öffnet in Kapitel 2.</p>':''));
}
function vote(state) {
  if(!state.me||state.me.voted) return panel('FINALE','Geheime Abstimmung','<div class="vote-meter"><progress value="'+state.voteCount+'" max="'+state.size+'"></progress><p>'+state.voteCount+' von '+state.size+' Stimmen abgegeben</p></div>'+
      (state.me?.voted?'<p class="success">'+icon('check')+' Deine Stimme wurde verbindlich gespeichert.</p>':''));
  return panel('FINALE','Geheime Abstimmung','<div class="vote-meter"><progress value="'+state.voteCount+'" max="'+state.size+'"></progress><p>'+state.voteCount+' von '+state.size+' Stimmen abgegeben</p></div>'+
   '<form data-form="vote">'+field('Wen beschuldigst du?','<select name="suspect" required><option value="">Person wählen</option>'+[...state.cards,...(state.extraAccused??[])].map(c=>'<option value="'+e(c.id)+'">'+e(c.name)+' · '+e(c.job)+'</option>').join('')+'</select>')+
   field('Welches Motiv hatte die Person?','<select name="motive" required><option value="">Motiv wählen</option>'+state.motives.map(m=>'<option value="'+e(m.id)+'">'+e(m.text)+'</option>').join('')+'</select>')+
   (state.reasonRequired?field('Begründe deine Wahl','<textarea name="reason" minlength="12" maxlength="700" rows="3" placeholder="Welche Beobachtung stützt deine Schlussfolgerung?" required></textarea>'):'')+
   '<details class="vote-proof"><summary>Bis zu zwei entscheidende Beweise auswählen (optional)</summary><fieldset class="vote-evidence"><legend class="sr-only">Beweise</legend>'+state.evidence.map(i=>'<label class="check"><input type="checkbox" name="proof" value="'+e(i.id)+'">'+e(i.title)+'</label>').join('')+'</fieldset></details>'+
   '<p class="form-error" aria-live="polite"></p><button class="btn primary" type="submit" '+(state.timers.remaining!=null?'disabled':'')+'>'+icon('lock')+' Stimme verbindlich abgeben</button></form>');
}
function finale(state) {
  const chronology=state.finale.chronology?.length?panel('REKONSTRUKTION','Gesicherte Zeitlinie',
    '<ol class="timeline">'+state.finale.chronology.map(event=>'<li><time>'+e(event.time)+'</time><span>'+e(event.observation)+'</span></li>').join('')+'</ol>'):'';
  const finish=state.finale, own=finish.results.find(x=>x.uid===state.uid);
  return '<div class="content-stack">'+panel('AUFLÖSUNG',e(finish.culprit),'<p class="lede">'+e(finish.motive)+'</p>'+finish.story.map(p=>'<p>'+e(p)+'</p>').join('')+
   '<div class="row">'+(state.host&&!state.screen?audioLine('Auflösung anhören','narration'):'')+audioTranscript(state.finale.audioTranscript)+'</div>')+
   panel('ERGEBNIS','Die Ermittlungsleistung','<p>'+finish.correct+' von '+finish.eligible+' ermittelnden Personen haben den Täter identifiziert. '+finish.participated+' davon haben abgestimmt.</p>'+
    (state.mode==='investigation'?'<p>Teamrätsel · '+(finish.puzzle?'Gelöst':'Offen')+'</p>':'')+
    (own?'<div class="callout"><strong>Dein Ergebnis · '+own.total+' Punkte</strong><p>Täter '+(own.suspect?'✓':'–')+' · Motiv '+(own.motive?'✓':'–')+' · Beweise '+own.evidence+' · Aufgaben '+own.missions+'</p></div>':'')+
    (state.me?.reason?'<div class="callout"><strong>Deine Begründung</strong><p>'+e(state.me.reason)+'</p></div>':'')+
    '<ul class="plain rankings">'+finish.results.map(x=>'<li><strong>'+e(x.name)+'</strong><span>'+x.total+' Punkte</span></li>').join('')+'</ul>'+
    finish.awards.map(award=>'<p class="award">'+icon('check')+' <strong>'+e(award.title)+'</strong> '+e(award.names.join(', '))+'</p>').join(''))+
    (state.mode==='dinner'&&state.me?panel('FREIWILLIG','Schauspielerische Leistung',state.me.actingVoted?'<p class="success">Deine Stimme ist gespeichert.</p>':
      '<form data-form="actingVote">'+field('Wessen Darstellung hat dich überzeugt?','<select name="target" required><option value="">Eine Person wählen</option>'+state.players.filter(p=>p.uid!==state.uid).map(p=>'<option value="'+e(p.uid)+'">'+e(p.name)+'</option>').join('')+'</select>')+
      '<p class="form-error" aria-live="polite"></p><button class="btn ghost" type="submit">Stimme abgeben</button></form>'):'')+'</div>'+chronology;
}
function controls(state) {
  return '<div class="row control-row">'+(state.host&&state.phase<6?
    button(state.timers.remaining==null?'Pause':'Fortsetzen',state.timers.remaining==null?'pause':'resume','ghost',state.timers.remaining==null?'pause':'play')+
    button('+5 Min.','extend','ghost','clock')+
    (state.phase<5?button(state.phase===4?'Abstimmung öffnen':'Nächstes Kapitel','next','primary','arrow'):button('Auswerten','finish','primary','check','data-finish="1" disabled')):'')+
    (state.screen?button('Vollbild','fullscreen','ghost','screen'):'')+
    (state.host&&!state.screen?button('Bildschirm-Link','share-screen','ghost','screen'):'')+
    (state.host&&state.uid?button('Öffentliche Ansicht','toggle-screen','ghost','screen'):'')+
    (state.host&&state.screen?button('Private Ansicht','toggle-screen','ghost','lock'):'')+
    (state.host?button('Raum löschen','delete-dialog','danger'):'')+'</div>';
}
function nextSteps(state) {
  if(state.phase>=6) return '';
  const count=state.evidence.length;
  const fresh=state.evidence.filter(item=>item.phase===state.phase).length;
  const task=state.me?.task;
  const missions=state.me?.role?.missions?.filter(m=>!m.done).length||0;
  let activity='';
  if(state.phase===5) activity=button(state.me?.voted?'Abstimmungsfortschritt':'Zur Abstimmung','section','compact','check','data-section="vote"');
  else if(state.mode==='investigation'&&state.me) {
    activity=state.phase===0||task?.open&&!task.done||state.puzzle&&!state.puzzle.solved?
      button(state.puzzle&&!state.puzzle.solved?'Rekonstruktion offen':'Aufgaben ansehen','section','compact','bolt','data-section="tasks"'):
      button('Zu den Verhören','section','compact','message','data-section="interviews"');
  } else if(state.me) activity=button(missions?missions+' offene '+(missions===1?'Mission':'Missionen'):'Rollenakte ansehen','section','compact','lock','data-section="role"');
  const label=count?count+' Beweise'+(fresh?' · '+fresh+' neu':''):'Beweise ab Kapitel 1';
  return '<div class="next-steps">'+button(label,'section','compact','folder','data-section="wall"')+activity+
    (state.phase===4?'<span>Danach folgt die Abstimmung.</span>':'')+'</div>';
}
export function game(state,section,offline) {
  const m=modes[state.mode];
  const tabs=[['chapter',state.phase===6?'Auflösung':'Kapitel','book'],['wall','Ermittlungswand','folder']];
  if(state.me) {
    if(state.mode==='investigation') tabs.push(['interviews','Verhöre','search'],['tasks','Aufgaben','bolt']);
    else tabs.push(['role','Meine Rolle','lock'],['messages','Nachrichten','message']);
    tabs.push(['notes','Notizen','file']);
  }
  if(state.phase===5) tabs.push(['vote','Abstimmen','check']);
  if(!tabs.some(t=>t[0]===section)) section='chapter';
  const display=state.phase===6?'Das Finale':state.phase===0?'Einführung':state.phase===5?'Finale':'Kapitel '+state.phase+' von 4';
  const title=state.phase===6?'Die Auflösung':state.chapter?.title||state.title;
  const edition=archivedEdition(state.caseId);
  const mainContent={
    chapter:()=>state.phase===6?finale(state):panel('DIE LAGE',e(state.chapter.title),'<div class="story-text">'+textParagraphs(state.chapter.text)+'</div><div class="callout"><strong>'+ (state.phase===5?'Eure Aufgabe':'Gesprächsimpuls') +'</strong><p>'+e(state.chapter.prompt)+'</p></div>'+optionalHints(state.chapter)+'<div class="row">'+(state.host&&!state.screen?audioLine(state.phase===0?'Einleitung anhören':'Kapitel anhören','narration'):'')+audioTranscript(state.chapter.audioTranscript)+
      (state.phase===5?button('Zur Abstimmung','section','primary','arrow','data-section="vote"'):'')+
      (state.phase<5&&state.me?button(state.me.ready?'Bereitschaft gemeldet':'Bereit fürs nächste Kapitel','phaseReady','ghost','check',state.me.ready?'disabled':''):'')+'</div>'),
    wall:()=>wall(state),interviews:()=>interviews(state),tasks:()=>investigationTasks(state),role:()=>roleView(state),messages:()=>messages(state),vote:()=>vote(state),
    notes:()=>panel('NUR FÜR DICH','Ermittlungsnotizen','<form data-form="note">'+field('Deine Aufzeichnungen','<textarea name="text" maxlength="6000" rows="9" placeholder="Welche Aussagen passen zusammen?">'+e(state.me.note)+'</textarea>')+
      '<p class="micro">Deine Notizen werden mit deiner Spielanmeldung gespeichert.</p><p class="form-error" aria-live="polite"></p><button class="btn primary" type="submit">Notizen speichern</button></form>')
  };
  return header(state)+'<main id="main" class="wrap game-shell '+(state.screen?'screen-mode':'')+'" '+attr('case',state.caseId)+' '+theme(state.caseId)+'><div id="offline" role="status" class="offline" '+(offline?'':'hidden')+'>Verbindung unterbrochen. Der letzte synchronisierte Stand bleibt sichtbar.</div>'+
   '<section class="case-banner chapter-banner" '+attr('phase',state.phase)+' '+attr('mode',state.mode)+'><div><p class="eyebrow"><span></span> '+e(display.toLocaleUpperCase('de'))+'</p><h1>'+e(title)+'</h1><p class="case-line">'+e(state.title)+' <span>·</span> '+e(state.subtitle)+(edition?' <span>·</span> '+e(edition):'')+'</p></div>'+
   (state.phase<6?'<div class="timer-wrap"><span>'+icon('clock',18)+' <time id="timer" aria-label="Verbleibende Zeit">–:–</time></span><small id="phase-status"></small></div>':'')+'</section>'+
   '<div class="phase-track" aria-label="Spielfortschritt">'+phases.map((name,i)=>'<span class="'+(i===state.phase?'current':i<state.phase?'past':'')+'" title="'+e(name)+'" '+(i===state.phase?'aria-current="step"':'')+'></span>').join('')+'</div>'+
   '<div class="game-tools">'+controls(state)+'</div>'+nextSteps(state)+
   '<nav class="tabs" aria-label="Fallakte">'+tabs.map(([id,text,glyph])=>'<button data-action="section" '+attr('section',id)+' '+(section===id?'aria-current="page"':'')+'>'+icon(glyph,17)+'<span>'+text+'</span></button>').join('')+'</nav>'+
   '<div class="game-content">'+mainContent[section]()+'</div></main>'+footer();
}
