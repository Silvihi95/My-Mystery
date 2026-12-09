import {caseById} from './fallbibliothek.mjs';
import {audioEvidence,audioLine,audioTranscript,interviewPanel,e,icon,textParagraphs,visualEvidence} from './views.mjs';

const sections={
  scene:'Tatort',interviews:'Befragungen',evidence:'Beweise',links:'Verknüpfungen',notebook:'Notizbuch',verdict:'Rekonstruktion'
};
const action=(text,name,id='',style='ghost')=>
  `<button type="button" class="btn ${style}" data-action="solo-${name}" data-id="${e(id)}">${e(text)}</button>`;
const option=(id,text,selected)=>
  `<option value="${e(id)}"${id===selected?' selected':''}>${e(text)}</option>`;
const select=(name,label,options,selected='',required=true)=>
  `<label class="field"><span>${e(label)}</span><select name="${e(name)}"${required?' required':''}>${option('','Bitte auswählen',selected)}
  ${options.map(({id,text})=>option(id,text,selected)).join('')}</select></label>`;
const form=(kind,contents,label,attrs='')=>
  `<form class="solo-form" data-form="solo-${kind}" ${attrs}>${contents}<button class="btn primary" type="submit">${e(label)}</button><p class="form-error" role="status"></p></form>`;

function scene(s) {
  const traces=s.evidence.filter(lead=>lead.phase===s.phase);
  const next=s.checklist.every(item=>item.done>=item.total);
  return `<div class="solo-panel"><h3>Ermittlungsauftrag</h3><ul class="solo-checklist">${s.checklist.map(item=>
    `<li>${e(item.label)} <strong>${Math.min(item.done,item.total)} / ${item.total}</strong></li>`).join('')}</ul>
    ${s.phase<4?(next?action('Nächstes Kapitel','advance','','primary'):'<p>Schließe die offenen Schritte ab, um weiterzuermitteln.</p>'):
      s.canReconstruct?action('Rekonstruktion öffnen','tab','verdict','primary'):'<p>Danach ist die Rekonstruktion verfügbar.</p>'}
  </div>
  <div class="solo-panel"><h3>${e(s.chapter.title)}</h3>
    ${textParagraphs(s.phase===1?s.briefing:s.visited?'':'Die neue Tatortakte ist eingetroffen.')}
    ${s.phase===1&&s.visited?audioLine('Einleitung anhören','intro')+audioTranscript(s.introTranscript):''}
    ${s.visited?`${textParagraphs(s.chapter.text)}<p class="solo-prompt">${e(s.chapter.prompt)}</p>${audioLine('Kapitel anhören','narration')+audioTranscript(s.chapter.audioTranscript)}
      <h3>Spuren vor Ort</h3><div class="solo-buttons">${traces.map(lead=>action(lead.title,'trace',lead.id)).join('')}</div>
      <div class="solo-buttons solo-shortcuts">${action('Personen befragen','tab','interviews')}${action('Schlussfolgerungen prüfen','tab','links')}</div>`:
      (s.phase===1?audioLine('Einleitung anhören','intro')+audioTranscript(s.introTranscript):'')+action('Tatortakte untersuchen','scene','','primary')}
  </div>
  <details class="solo-panel"><summary>Optionale Hinweise (${s.hints.length}/3)</summary>
    <ol>${s.hints.map(text=>`<li>${e(text)}</li>`).join('')}</ol>
    ${s.hints.length<3?action('Nächsten Hinweis öffnen','hint'):''}
  </details>`;
}

function interviews(s,selected) {
  return `<div class="solo-grid">${s.suspects.map(person=>`
    <article class="solo-panel"><div class="solo-person">
      ${person.avatar?`<img src="./${e(person.avatar)}" alt="" width="68" height="80" loading="lazy">`:''}
      <div><h3>${e(person.name)}</h3><p class="muted">${e(person.job)}</p></div></div>
      <p>${e(person.description)}</p><dl class="solo-dossier">
      <dt>Angegebenes Alibi</dt><dd>${e(person.alibi||'Noch keine Aussage aufgenommen.')}</dd>
      <dt>Mögliches Motiv</dt><dd>${e(person.motive||'Wird bei weiteren Nachfragen ergänzt.')}</dd></dl>
      ${interviewPanel(person,person.scenes)}
      ${person.questions.length?person.questions.map(q=>q.answer?`<details data-solo-key="${e(q.id)}"${selected===q.id?' open':''}>
        <summary>${e(q.question)}</summary><blockquote>${e(q.answer)}</blockquote>${audioLine('Antwort anhören','listen-answer',person.id,q.id)}</details>`:
        action(q.question,'ask',q.id)).join(''):'<p class="muted">Weitere Fragen folgen nach der Tatortprüfung oder nach früheren Aussagen.</p>'}
    </article>`).join('')}</div>`;
}

function evidence(s,selected) {
  if(!s.evidence.length) return '<p class="solo-panel">Öffne am Tatort die aktuelle Kapitelakte, um Spuren zu finden.</p>';
  return `<div class="solo-grid">${s.evidence.map(lead=>`<article class="solo-panel">
    <p class="eyebrow">${e(lead.kind)} · Kapitel ${lead.phase}</p>
    ${lead.read?`<details data-solo-key="${e(lead.id)}"${selected===lead.id?' open':''}><summary>${e(lead.title)}</summary>
      <button type="button" class="btn ghost" data-action="document-solo" data-id="${e(lead.id)}">Akte öffnen</button>${visualEvidence(lead,s.caseId)}${audioEvidence(lead)}</details>`:
      `<h3>${e(lead.title)}</h3>${'<button type="button" class="btn ghost" data-action="document-solo" data-id="'+e(lead.id)+'">Akte öffnen</button>'}`}
  </article>`).join('')}</div>`;
}

function links(s,selected) {
  const sources=s.evidence.filter(lead=>lead.read).map(({id,title})=>({id,text:title}));
  for(const person of s.suspects) for(const q of person.questions) {
    if(q.answer) sources.push({id:q.id,text:person.name+' · '+q.question});
  }
  const descriptions=new Map(sources.map(({id,text})=>[id,text]));
  const types=['stützt','widerspricht','offen'].map(text=>({id:text,text}));
  return `<div class="solo-panel"><h3>Ermittlungsnetz</h3>
    <p>Vergleiche Aussagen mit unabhängigen Belegen. Du kannst einen Widerspruch, eine Bestätigung oder eine offene Frage festhalten.</p>
    ${sources.length>=2?form('link',select('from','Erste Quelle',sources)+select('to','Zweite Quelle',sources)+
      select('kind','Zusammenhang',types)+'<label class="field"><span>Beobachtung</span><textarea name="text" required minlength="3" maxlength="400" rows="2"></textarea></label>',
      'Verknüpfung speichern'):'<p>Öffne mindestens zwei Akten oder Antworten.</p>'}
    ${s.links.length?`<ul class="solo-list">${s.links.map(l=>`<li><strong>${e(descriptions.get(l.from))} · ${e(l.kind)} · ${e(descriptions.get(l.to))}</strong>
      <p>${e(l.text)}</p>${action('Verknüpfung entfernen','unlink',l.id)}</li>`).join('')}</ul>`:''}</div>
    <div class="solo-panel"><h3>Schlussfolgerungen prüfen</h3>
      ${s.tasks.length?s.tasks.map(t=>`<details data-solo-key="task-${t.id}"${selected==='task-'+t.id?' open':''}><summary>${e(t.title)}${t.done?' · Geprüft':''}</summary>
        <p>${e(t.prompt)}</p><p class="muted">Bezugsakte: ${e(descriptions.get(t.evidence))}</p>
        ${t.done?'':form('deduce',select('choice','Schlussfolgerung',t.choices.map((text,index)=>({id:String(index),text}))),
        'Schlussfolgerung prüfen',`data-id="${t.id}"`)}</details>`).join(''):'<p>Untersuche Beweisakten, um Schlussfolgerungen freizuschalten.</p>'}
    </div>`;
}

function verdict(s,draft) {
  if(!s.reconstruction) return '<p class="solo-panel">Schließe alle vier Kapitel ab. Deine offenen Schritte stehen unter Tatort.</p>';
  const people=[...s.suspects,...(s.extraAccused??[])].map(({id,name})=>({id,text:name}));
  const proofs=s.evidence.filter(lead=>lead.read).map(({id,title})=>({id,text:title}));
  const {title,prompt,items}=s.reconstruction;
  const cards=items.map((item,i)=>({...item,label:String.fromCharCode(65+i)}));
  const options=cards.map(({id,label})=>({id,text:'Karte '+label}));
  return `<div class="solo-panel"><h3>${e(title)}</h3><p>${e(prompt)}</p>
    <p>Ordne die Ereignisse vom frühesten bis zum spätesten. Ergänze Person, Motiv und mindestens eine untersuchte Akte.</p>
    <ul class="solo-event-cards">${cards.map(card=>`<li><strong>Karte ${card.label}</strong><p>${e(card.text)}</p></li>`).join('')}</ul>
    ${form('accuse',`<div class="solo-timeline">${cards.map((_,i)=>select('event'+i, 'Position '+(i+1),options,draft['event'+i])).join('')}</div>
      <div class="solo-grid">${select('suspect','Verdächtige Person',people,draft.suspect)}
      ${select('motive','Motiv',s.motives,draft.motive)}${select('proof','Beweis',proofs,draft.proof)}
      ${select('extra','Zweiter Beweis (optional)',proofs,draft.extra,false)}</div>
      <p>Nach der endgültigen Anklage öffnet sich die Auflösung.</p>`,'Anklage prüfen und bestätigen')}
  </div>`;
}

function finale(s) {
  const {result}=s;
  const recordings=s.evidence.filter(lead=>lead.read&&lead.audio);
  const correct=result.suspect&&result.motive&&result.sequence;
  const checks=[['Person',result.suspect],['Motiv',result.motive],['Tathergang',result.sequence]];
  return `<div class="solo-panel"><h2 tabindex="-1">${correct?'Fall gelöst':'Fall ausgewertet'}</h2>
    <ul class="solo-checklist">${checks.map(([label,pass])=>`<li>${label}<strong>${pass?'Richtig':'Abweichung'}</strong></li>`).join('')}</ul>
    <dl class="solo-dossier"><dt>Tragfähige Belege</dt><dd>${result.supporting} / ${result.submitted}</dd>
    <dt>Untersuchte Akten</dt><dd>${result.inspected} / ${result.evidenceTotal}</dd>
    <dt>Aufgenommene Antworten</dt><dd>${result.interviews} / ${result.interviewTotal}</dd>
    <dt>Geprüfte Schlussfolgerungen</dt><dd>${result.deductions} / ${result.deductionTotal}</dd>
    <dt>Verknüpfungen</dt><dd>${result.links}</dd><dt>Genutzte Hinweise</dt><dd>${result.hints}</dd></dl></div>
    <div class="solo-panel"><h3>Auflösung</h3>${audioLine('Rekonstruktion anhören','narration')+audioTranscript(result.audioTranscript)}<p><strong>${e(result.verdictName)}</strong> · ${e(result.verdictMotive)}</p>
    ${result.explanation.map(text=>`<p>${e(text)}</p>`).join('')}
    <h3>Rekonstruierter Ablauf</h3><ol>${result.timeline.map(text=>`<li>${e(text)}</li>`).join('')}</ol>
    <h3>Tragende Beweise</h3>${result.proof.map(lead=>`<details><summary>${e(lead.title)}</summary><button type="button" class="btn ghost" data-action="document-solo" data-id="${e(lead.id)}">Akte öffnen</button>${visualEvidence(lead,s.caseId)}${audioEvidence(lead)}</details>`).join('')}
    ${action('Fall von vorn beginnen','restart')}</div>
    ${recordings.length?`<details class="solo-panel"><summary>Gesammelte Tonbeweise</summary>
      ${recordings.map(lead=>`<article><h3>${e(lead.title)}</h3>${visualEvidence(lead,s.caseId)}${audioEvidence(lead)}</article>`).join('')}</details>`:''}`;
}

export function soloView(s,tab,selected,local) {
  const c=caseById(s.caseId);
  const screens={
    scene:()=>scene(s),interviews:()=>interviews(s,selected),evidence:()=>evidence(s,selected),
    links:()=>links(s,selected),notebook:()=>`<div class="solo-panel"><h3>Persönliche Aufzeichnungen</h3>
    <label class="field"><span>Deine Notizen zu diesem Fall</span><textarea id="solo-notes" maxlength="12000" rows="9">${e(local.note)}</textarea></label>
    <p id="solo-note-status" role="status">Die Notizen bleiben in diesem Browserprofil.</p></div>`,
    verdict:()=>verdict(s,local.draft??{})
  };
  return `<header class="topbar"><div class="top-inner solo-top">
    <button class="brand" data-action="home"><img src="./assets/mark.png" alt="" width="31" height="34"><span>My-Mystery</span></button>
    <div class="solo-buttons">${action('Spielstand laden','reload')}<button class="icon-btn" data-action="settings" aria-label="Einstellungen">${icon('gear')}</button></div></div></header>
    <main id="main" class="wrap solo" style="--case-accent:${e(c.accent)}">
      <header class="solo-hero"><img src="./${e(c.scene)}" alt=""><div><p class="eyebrow">SOLO-ERMITTLUNG · ${s.result?'ABGESCHLOSSEN':'KAPITEL '+s.phase+' VON 4'}</p>
      <h1>${e(c.title)}</h1><p>${e(c.place)} · Ohne Zeitlimit</p></div></header>
      ${s.result?finale(s):`<nav class="solo-tabs" aria-label="Ermittlungsakte">${Object.entries(sections).map(([id,label])=>
        `<button type="button" class="btn ghost" data-action="solo-tab" data-id="${id}" ${tab===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav>
        <section aria-labelledby="solo-section"><h2 id="solo-section" tabindex="-1">${sections[tab]}</h2>${screens[tab]()}</section>`}
    </main>`;
}
