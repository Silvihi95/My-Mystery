const formats={
  Bericht:'report',Laborakte:'report',Plan:'map',Karte:'map',
  Fotoprotokoll:'photo',Videojournal:'video',Register:'register',
  Funkprotokoll:'phone',Kalender:'calendar',Quittung:'receipt',
  Brief:'letter',Vertrag:'letter',Aussage:'testimony',Gedächtnisnotiz:'testimony',
  Journal:'register',Protokoll:'register',Notiz:'note'
};

const labels={
  report:'Untersuchungsbericht',map:'Lageunterlage',photo:'Fotoprotokoll',video:'Überwachungsjournal',
  register:'Protokollauszug',phone:'Verbindungsprotokoll',calendar:'Kalenderauszug',receipt:'Beleg',
  letter:'Schriftstück',mail:'E-Mail-Auszug',chat:'Nachrichtenauszug',testimony:'Niederschrift',note:'Aktennotiz'
};

export function documentFormat(item) {
  if(item.artifact?.type==='route') return 'map';
  if(item.kind==='Videojournal') return 'video';
  if(item.artifact?.type==='photo') return 'photo';
  const references=[item.title,item.source,item.text,...(item.artifact?.fields?.flat()??[])].join(' ');
  if(/chat|kurznachricht|\bsms\b|messenger/i.test(references)) return 'chat';
  if(/e[- ]?mail|postfach|mailversand/i.test(references)) return 'mail';
  if(/telefon|anruf|mailbox|verbindung/i.test(item.title)) return 'phone';
  return formats[item.kind]||'note';
}

const imagePath=/^assets\/cases\/[a-z0-9-]+\/beleg-[1-3]\.webp$/;
function imageSheet(artifact,escape,modal) {
  if(artifact?.photo&&modal) {
    return '<figure class="document-image"><div tabindex="0" aria-label="Bild verschieben">'+
      '<img data-protected-photo alt="Bild zum freigegebenen Aktenbefund" hidden></div>'+
      '<figcaption>Illustration zum Aktenbefund</figcaption><p data-photo-status role="status">Bild wird geladen …</p></figure>';
  }
  if(!imagePath.test(artifact?.image??'')) return '';
  return '<figure class="document-image"><div tabindex="0" aria-label="Bild verschieben"><img src="./'+escape(artifact.image)+
    '" alt="Schauplatzillustration zur Akte" loading="lazy" decoding="async"></div>'+
    '<figcaption>Schauplatzillustration zur Akte</figcaption></figure>';
}

function statedPlaces(text) {
  const pattern=/\b(?:am|im|zum|zur|an der|an dem|neben dem|hinter dem)\s+([\p{Lu}][\p{L}–-]*)\b/gu;
  const place=/(?:flur|raum|gang|tor|hütte|parkplatz|saal|terrasse|zugang|eingang|treppe|brücke|deck|anlage|station|zimmer|ufer|kai|hafen)$/iu;
  return [...new Set([...text.matchAll(pattern)].map(match=>match[1]).filter(word=>place.test(word)))].slice(0,6);
}

function mapSheet(fields,text,escape,place) {
  const waypoints=['Anschluss','Trasse','Endpunkt'].map(key=>fields.find(([label])=>label===key)?.[1]);
  if(waypoints.every(Boolean)) {
    return '<figure class="document-map"><svg viewBox="0 0 360 70" role="img" aria-label="Dokumentierte Verbindung">'+
      '<path d="M56 35H304" fill="none" stroke="currentColor" stroke-width="2"/>'+
      [56,180,304].map((x,index)=>'<g><circle cx="'+x+'" cy="35" r="13"/><text x="'+x+
        '" y="39" text-anchor="middle">'+(index+1)+'</text></g>').join('')+
      '</svg><figcaption>Dokumentierte Verbindung · schematisch</figcaption><ol>'+
      waypoints.map(value=>'<li>'+escape(value)+'</li>').join('')+'</ol></figure>';
  }
  const places=fields.filter(([label])=>/^(?:Zugang|Route|Ort|Trakt|Raum|Messpunkt|Altflur|Seitentreppe|Endpunkt|Trasse)$/i.test(label));
  if(!places.length) places.push(...statedPlaces(text).map(place=>['Ortsangabe',place]));
  if(!places.length&&place) places.push(['Schauplatz laut Fallakte',place]);
  if(!places.length) return '';
  const width=places.length*106;
  return '<figure class="document-map"><svg viewBox="0 0 '+width+' 70" role="img" aria-label="Genannte Ortsbezüge">'+
    places.map((_,index)=>'<g><rect x="'+(index*106+3)+'" y="13" width="100" height="44" rx="3" fill="none" stroke="currentColor"/>'+
      '<text x="'+(index*106+53)+'" y="39" text-anchor="middle">'+(index+1)+'</text></g>').join('')+
    '</svg><figcaption>Ortsbezüge aus der Akte · ohne Maßstab</figcaption><ol>'+
    places.map(([label,value])=>'<li>'+escape(label)+' · '+escape(value)+'</li>').join('')+'</ol></figure>';
}

function fieldList(fields,escape) {
  if(!fields.length) return '';
  return '<dl class="document-fields">'+fields.map(([name,value])=>'<div><dt>'+escape(name)+
    '</dt><dd>'+escape(value)+'</dd></div>').join('')+'</dl>';
}

function extractedEntries(item,format,escape) {
  const values=[];
  if(['phone','video','calendar','register','map'].includes(format)) {
    const times=[...new Set(item.text.match(/\b(?:[01]?\d|2[0-3]):[0-5]\d(?:\s*Uhr)?\b/g)??[])];
    if(times.length) values.push(['Zeitangaben im Wortlaut',times.join(' · ')]);
  }
  if(format==='calendar') {
    const dates=[...new Set(item.text.match(/\b\d{1,2}\.\d{1,2}\.(?:\d{4})?\b/g)??[])];
    if(dates.length) values.push(['Datumsangaben im Wortlaut',dates.join(' · ')]);
  }
  if(format==='receipt') {
    const amounts=item.text.match(/\b\d+(?:[.,]\d{1,2})?\s*(?:Euro|EUR|€)/g)??[];
    if(amounts.length) values.push(['Beträge im Wortlaut',amounts.join(' · ')]);
  }
  return fieldList(values,escape);
}

function documentBody(text,format,escape) {
  const entries=text.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„])/u);
  const fragments=(entries.length>2?entries:[text]);
  const paragraphs=fragments.map(line=>'<p>'+escape(line)+'</p>').join('');
  if(format==='mail'||format==='chat') {
    // Standalone quotations are shown as excerpts. The record supplies no inferred sender or recipient.
    const excerpts=[...text.matchAll(/„([^“]{12,})“/g)].map(match=>match[1]);
    return '<div class="document-correspondence">'+paragraphs+'</div>'+(excerpts.length?'<figure class="document-excerpts"><figcaption>Wörtliche Auszüge</figcaption>'+
      excerpts.map(line=>'<blockquote>'+escape(line)+'</blockquote>').join('')+'</figure>':'');
  }
  return paragraphs;
}

export function evidenceSheet(item,escape,{id='',place=''}={}) {
  const format=documentFormat(item), artifact=item.artifact;
  const fields=artifact?.fields??[];
  const primary=fieldList([
    ['Aktenzeichen',item.id.toUpperCase()],['Aktenzeit',item.time],['Quelle',item.source]
  ],escape);
  const body=documentBody(item.text,format,escape);
  const supplementary=artifact?.observation&&item.text!==artifact.observation?
    '<details class="case-document-record"><summary>Ergänzender Aktenvermerk</summary><p class="case-document-entry">'+
      escape(artifact.observation)+'</p></details>':'';
  return '<article '+(id?'id="'+escape(id)+'" ':'')+'class="doc-paper evidence-sheet sheet-'+format+
    '"><header><p class="doc-meta">'+labels[format]+'</p><h3>'+escape(item.title)+'</h3></header>'+
    primary+(format==='map'?mapSheet(fields,item.text,escape,place):'')+
    imageSheet(artifact,escape,Boolean(id))+
    '<section class="document-original" aria-label="Inhalt der Akte">'+body+'</section>'+
    fieldList(fields,escape)+extractedEntries(item,format,escape)+supplementary+'</article>';
}
