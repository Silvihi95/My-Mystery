const define=(id,number,title,place,difficulty,description,investigation,dinner,accent)=>({
  id,number,title,place,difficulty,description,investigation,dinner,accent,
  cover:id==='snow'?'assets/weissgrat.webp':'assets/cases/'+id+'/titel.webp',
  scene:id==='snow'?'assets/weissgrat.webp':'assets/cases/'+id+'/szene.webp'
});
export const catalog=[
  define('snow','01','Tod im Schnee','Berghütte Weißgrat','Mittel bis anspruchsvoll','Ein Schneesturm schneidet eine abgelegene Berghütte von der Außenwelt ab. Als jemand stirbt, gerät die eingeschworene Runde ins Wanken.',[30,90],[90,120],'#a2bace'),
  define('testament','02','Das letzte Testament','Herrenhaus Dornhain','Mittel','Eine wohlhabende Familie kehrt zur Testamentseröffnung in ihr Herrenhaus zurück. Noch bevor alle Ansprüche geklärt sind, erschüttert ein Todesfall das Anwesen.',[45,85],[100,140],'#a9b88c'),
  define('luxus','03','Tödlicher Luxus','Yacht Asteria','Mittel','Ein exklusiver Abend auf einer Yacht im Mittelmeer nimmt eine tödliche Wendung. Zwischen Decks, Dienstwegen und alten Geschäften kommt niemand von Bord.',[50,95],[105,150],'#c5b797'),
  define('maske','04','Mord hinter der Maske','Ballsaal Palais Meridian','Anspruchsvoll','Ein Maskenball im Stil der 1920er-Jahre lebt von falschen Namen. Nach einem Todesfall werden Eintrittskarten, Kostüme und Flüstergespräche zu Beweisen.',[65,120],[120,180],'#d2ac70'),
  define('nordlicht','05','Das Schweigen der Nordlichter','Hotel Hrafnvík','Anspruchsvoll','Im isländischen Hotel Hrafnvík fällt während eines Unwetters der Strom aus. Ein Todesfall zwingt die Reisegruppe, die Ereignisse der Nacht zu rekonstruieren.',[65,115],[115,170],'#9ed0c1'),
  define('hochzeit','06','Bis dass der Tod euch scheidet','Schloss Lindenfels','Leicht bis mittel','Bei einer Hochzeit auf einem Landgut kommt ein Todesfall den Liebesschwüren zuvor. Zwischen Gästeliste und Sitzordnung finden sich alte Geschichten.',[45,75],[90,130],'#dfa4a6')
];
export const caseById=id=>catalog.find(c=>c.id===id)||catalog[0];
export const modeLimits={investigation:[2,7],dinner:[8,20]};
export function compatible(c,filter) {
  const count=Number(filter.players);
  return (!filter.difficulty||filter.difficulty===c.difficulty)&&Object.keys(modeLimits).some(mode=>{
    const [min,max]=modeLimits[mode];
    const [from,to]=c[mode];
    return (!filter.mode||filter.mode===mode)&&(!count||count>=min&&count<=max)&&
      (!filter.time||filter.time==='short'&&from<=75||filter.time==='medium'&&from<=120&&to>=76||filter.time==='long'&&to>120);
  });
}
