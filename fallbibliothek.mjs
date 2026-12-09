const categories={
  snow:'Todesfall',testament:'Todesfall',luxus:'Todesfall',maske:'Todesfall',nordlicht:'Todesfall',hochzeit:'Todesfall',
  abfahrt:'Vermisstenfall',mallorca:'Vermisstenfall',nebel:'Vermisstenfall',bord:'Vermisstenfall',
  zimmer307:'Täuschung',kunst:'Kunstdiebstahl'
};
const define=(id,number,title,place,difficulty,description,investigation,dinner,accent)=>({
  id,number,title,place,difficulty,description,investigation,dinner,accent,
  category:id==='zimmer307-40'?'Todesfall':id==='nordlicht-40'?'Vermisstenfall':categories[id.replace(/-(?:35|40)$/,'')],fresh:id.endsWith('-40')||Number(number)>=7,solo:[Math.round(investigation[0]*.8/5)*5,Math.round(investigation[1]*.8/5)*5],
  cover:id==='snow'?'assets/weissgrat.webp':'assets/cases/'+id+'/titel.webp',
  scene:id==='snow'?'assets/weissgrat.webp':'assets/cases/'+id+'/szene.webp'
});
const previousCatalog=[
  define("snow-40","01","Tod im Schnee","Chalet Tannenruh · Salzburg","Mittel bis anspruchsvoll","Nach einem Skiabend wird ein Freund im Whirlpool gefunden. Die vier anderen erinnern sich angeblich an nichts.",[30,90],[90,120],"#a2bace"),
  define("testament-40","02","Das letzte Testament","Haus Erlensee","Mittel","Zur Testamentseröffnung versammelt sich die Familie. Ein fehlendes Blatt wirft Fragen zur Todesnachricht auf.",[45,85],[100,140],"#a9b88c"),
  define("luxus-40","03","Tödlicher Luxus","Resort Miravela · Côte d’Azur","Mittel","Am ersten Abend fehlt der Gastgeber. In der Suite liegt ein Stuhl am Boden, in den Gästezimmern fehlen Wertstücke.",[50,95],[105,150],"#c5b797"),
  define("maske-40","04","Mord hinter der Maske","Palais Rabenstein · Wien","Anspruchsvoll","Um Mitternacht widersprechen sich die Aussagen über einen Gast. Beide Orte scheinen gut belegt.",[65,120],[120,180],"#d2ac70"),
  define("nordlicht-40","05","Das Schweigen der Nordlichter","See Kivijärvi · Finnisch-Lappland","Anspruchsvoll","In einer verlassenen Hütte liegen Unterlagen einer vermissten Person. Am Morgen steckt eine Warnung an der Unterkunft.",[65,115],[115,170],"#9ed0c1"),
  define("hochzeit-40","06","Bis dass der Tod euch scheidet","Gut Altenbrück · Havel","Leicht bis mittel","Ein Video unterbricht die Hochzeitsfeier. Kurz darauf wird ein Gast im Dienstgang gefunden.",[45,75],[90,130],"#dfa4a6"),
  define('abfahrt-35','07','Die letzte Abfahrt','Piste Sonnenkar · Tirol','Mittel','Auf der letzten Abfahrt hört eine Freundesgruppe einen Schrei. Erst am nächsten Morgen tauchen Ski neben der Piste auf.',[50,95],[100,150],'#9fbdda'),
  define('mallorca-35','08','Die letzte Runde','Finca Son Vent · Mallorca','Mittel','Musik und Spiele auf der Terrasse. Eine Person geht los, um Getränke zu holen, und kehrt nicht zurück.',[50,90],[105,150],'#d2ae75'),
  define("nebel-40","09","Verloren im Nebel","Víkurdalur · Island","Anspruchsvoll","Im Nebel steht ein verlassener Mietwagen. Die Kamera im Wagen hat ihre Gruppe schon am Flughafen fotografiert.",[60,110],[110,175],"#a9b8c5"),
  define("bord-40","10","Über Bord","Calandra · Atlantik","Anspruchsvoll","Nach der nächtlichen Suche wird eine vermisste Person auf einer Insel aufgenommen. Ihre Erinnerung reicht kaum bis zur Reling.",[60,115],[110,170],"#9ab9ae"),
  define("zimmer307-40","11","Zimmer 307","Verlassenes Hotel Falkenbrunn","Mittel bis anspruchsvoll","Eine Gruppe erkundet ein seit Jahrzehnten verlassenes Hotel. Die ältesten Unterlagen führen immer wieder zu Zimmer 307.",[55,100],[105,155],"#aeb18d"),
  define('kunst-35','12','Die Kunst der Täuschung','Galerie Atrium · Hamburg','Anspruchsvoll','Vor dem versammelten Publikum fällt bei einer Vernissage der Vorhang. Das wertvolle Gemälde dahinter ist verschwunden.',[65,120],[115,180],'#d2a887')
];
export const catalog=previousCatalog.map(c=>({...c,assetId:c.id,id:c.id.replace(/-(?:35|40)$/,'')+'-41'}));
export const archive=[
  ...previousCatalog.map(c=>({...c, title:c.title+' · Fassung '+(c.id.endsWith('-40')?'4.0':'3.5')})),
  define('snow','01','Tod im Schnee','Berghütte Weißgrat','Mittel bis anspruchsvoll','Ein Schneesturm schneidet eine abgelegene Berghütte von der Außenwelt ab. Als jemand stirbt, gerät die eingeschworene Runde ins Wanken.',[30,90],[90,120],'#a2bace'),
  define('testament','02','Das letzte Testament','Herrenhaus Dornhain','Mittel','Eine wohlhabende Familie kehrt zur Testamentseröffnung in ihr Herrenhaus zurück. Noch bevor alle Ansprüche geklärt sind, erschüttert ein Todesfall das Anwesen.',[45,85],[100,140],'#a9b88c'),
  define('luxus','03','Tödlicher Luxus','Yacht Asteria','Mittel','Ein exklusiver Abend auf einer Yacht im Mittelmeer nimmt eine tödliche Wendung. Zwischen Decks, Dienstwegen und alten Geschäften kommt niemand von Bord.',[50,95],[105,150],'#c5b797'),
  define('maske','04','Mord hinter der Maske','Ballsaal Palais Meridian','Anspruchsvoll','Ein Maskenball im Stil der 1920er-Jahre lebt von falschen Namen. Nach einem Todesfall werden Eintrittskarten, Kostüme und Flüstergespräche zu Beweisen.',[65,120],[120,180],'#d2ac70'),
  define('nordlicht','05','Das Schweigen der Nordlichter','Hotel Hrafnvík','Anspruchsvoll','Im isländischen Hotel Hrafnvík fällt während eines Unwetters der Strom aus. Ein Todesfall zwingt die Reisegruppe, die Ereignisse der Nacht zu rekonstruieren.',[65,115],[115,170],'#9ed0c1'),
  define('hochzeit','06','Bis dass der Tod euch scheidet','Schloss Lindenfels','Leicht bis mittel','Bei einer Hochzeit auf einem Landgut kommt ein Todesfall den Liebesschwüren zuvor. Zwischen Gästeliste und Sitzordnung finden sich alte Geschichten.',[45,75],[90,130],'#dfa4a6'),
  define('nebel','09','Verloren im Nebel','Südküste Islands · Dyrhólafjara','Anspruchsvoll','Ein leerer Mietwagen an der Südküste und eine schwer deutbare Sprachnachricht sind der Ausgangspunkt für die Suche.',[60,110],[110,175],'#a9b8c5'),
  define('bord','10','Über Bord','Kreuzfahrtschiff Meridian','Anspruchsvoll','Ein Passagier fehlt bei der Nachtzählung. Ausgerechnet im entscheidenden Zeitfenster bricht ein Kamerabild ab.',[60,115],[110,170],'#9ab9ae'),
  define('zimmer307','11','Zimmer 307','Hotel Tannengrund · Schwarzwald','Mittel bis anspruchsvoll','Eine anonyme Einladung bringt alte Freunde in ein geschlossenes Hotel. Der abendliche Rundgang beginnt in einem verlassenen Zimmertrakt.',[55,100],[105,155],'#aeb18d'),
  define('abfahrt','07','Die letzte Abfahrt','Sonnenkar · Tirol','Mittel','Eine Person verschwindet nach dem letzten Skitag. Ein Paar herrenlose Skier und widersprüchliche Erinnerungen führen die Suche in verschiedene Richtungen.',[50,95],[100,150],'#9fbdda'),
  define('mallorca','08','Schatten über Mallorca','Finca Es Lledoner · Mallorca','Mittel','Nach einer Partynacht bleibt ein Zimmer leer. Wer zuletzt am Tor stand, erzählen die Gäste sehr unterschiedlich.',[50,90],[105,150],'#d2ae75'),
  define('kunst','12','Die Kunst der Täuschung','Galerie Atrium · Hamburg','Anspruchsvoll','Bei einer exklusiven Vernissage verschwindet ein bedeutendes Gemälde. Die Gäste geben widersprüchliche Auskünfte über den Abend.',[65,120],[115,180],'#d2a887')
];
export const caseById=id=>catalog.find(c=>c.id===id)||archive.find(c=>c.id===id)||catalog[0];
export function archivedEdition(id) {
  if(!archive.some(entry=>entry.id===id)) return '';
  const version=id.match(/-([34])([05])$/u);
  return version?'Fassung '+version[1]+'.'+version[2]:'Archivfassung';
}
export const modeLimits={investigation:[2,7],dinner:[8,20]};
export function compatible(c,filter) {
  const count=Number(filter.players);
  if(filter.difficulty&&filter.difficulty!==c.difficulty||filter.category&&filter.category!==c.category) return false;
  const timeFits=([from,to])=>!filter.time||filter.time==='short'&&from<=75||
    filter.time==='medium'&&from<=120&&to>=76||filter.time==='long'&&to>120;
  if((!filter.mode||filter.mode==='solo')&&(!count||count===1)&&timeFits(c.solo)) return true;
  return Object.keys(modeLimits).some(mode=>{
    const [min,max]=modeLimits[mode];
    return (!filter.mode||filter.mode===mode)&&(!count||count>=min&&count<=max)&&timeFits(c[mode]);
  });
}
