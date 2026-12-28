// Keep the original tour's storage key and import format intact.
const drivers=[6,1,16],books=[book],tourNames=['Road to the AFL','Number Twelve','The Roar of Five'];
const rematchLines=[
 [
  "Twelve’s still hanging on the hook. Race me back, birthday boy?",
  "My loaf needs another ten minutes. Just enough time for a rematch.",
  "You came in a beat late, Harry. Count me in again.",
  "I keep a spare set of tyres under the caravan. Our little secret.",
  "You nearly caught me down that wing. Again?",
  "Speak up, Harry. I can’t hear you over the engine!",
  "I saw you looking across the ground that time.",
  "I kept the pressure on. You kept your head. Try again?",
  "Bud heard you call it before I did.",
  "Window seat’s mine. I might swap for another race.",
  "I took the front spot that time. Come round again!",
  "I’ll put another layer of paper on it while you get ready.",
  "Your brother’s still waiting for that signal.",
  "You can tell Lu I beat you both. Or we can go again.",
  "You nearly had me, Harry. Get that microphone ready."
 ],
 [
  "Back to the rug, little one. Ready, set…",
  "You reckon we can catch that footy this time?",
  "I’ll save a slice for you, birthday girl.",
  "I’m picking you first anyway, Bess.",
  "Keep running after you give it off. Ready?",
  "Want to try that turn again? I’ll show you slowly.",
  "Keep your eye on the red ribbon.",
  "I’ll wave so you can spot me this time.",
  "I’ve got another route on the map. Want a look?",
  "Bud’s sitting on the remote. Fancy another lap?",
  "That gust nearly took my hat off. Again?",
  "We can squeeze in another race before the postie comes.",
  "You beat the chairs, Bess. Now come after me!",
  "Bag’s packed. We’ve got time for another go.",
  "I got you that time, Bess. Harry’s already pouring the drinks!"
 ]
];
const journeys=[{chapters,episodes,radio}];
for(const [index,rows] of [harryTour,bessicaTour].entries()){
 const slot=index+1;
 const fresh=newBook();
 try{
  let data=JSON.parse(localStorage.getItem(SAVE+'.story.'+slot)??localStorage.getItem(SAVE+'.'+slot));
  if(data&&Array.isArray(data.stars)&&data.stars.length===15&&data.times?.length===15){
   fresh.cleared=clamp(data.cleared|0,0,15);
   fresh.stars=data.stars.map(v=>v&7);fresh.times=data.times.map(v=>Number.isFinite(v)&&v>0?v:0);
   fresh.finish=data.finish;fresh.welcome=!!data.welcome;fresh.celebrated=!!data.celebrated
  }
 }catch{storageOK=false}
 books.push(fresh);if(fresh.cleared||fresh.stars.some(Boolean)||fresh.welcome)saveSlot(slot);
 journeys.push({
  chapters:rows.map(([track,id,title,dialogue,,, ,end])=>[track,id,title,dialogue,end,id===6?"I remember when your feet barely reached the pedals. Look at that kart now!":id===5?"I can see that kart all the way from the stands!":chapters.find(ch=>ch[1]===id)?.[5]||"Sharp colours! Let’s see if I can keep them in sight."]),
  episodes:rows.map((row,i)=>[...row.slice(2,8),rematchLines[index][i]]),
  radio:rows.map(row=>row[8])
 })
}
let campaign=0,secondRival=null;
const unlocked=()=>books[0].cleared<15?0:books[1].cleared<15?1:2;
const rosterSize=()=>fullCup()?18:unlocked()===2?17:16;
const dualFinal=()=>story&&campaign===2&&stage===14;
const featured=c=>c===rival||c===secondRival;
const opponents=()=>dualFinal()?'Lu and Harry':names[chapters[stage][1]];
const starCount=b=>b.stars.reduce((sum,m)=>sum+(m&1)+((m>>1)&1)+((m>>2)&1),0);
function bookKey(index){return SAVE+(index?'.story.'+index:'')}
function saveSlot(index){
 try{localStorage.setItem(bookKey(index),JSON.stringify(books[index]));storageOK=true}catch{storageOK=false}
}
function loadTour(index){
 if(index<0||index>unlocked())return;
 titleScene.remember(index);story=true;campaign=index;pick=drivers[index];book=books[index];
 ({episodes,chapters,radio}=journeys[index]);tally();
 showStage(min(14,book.cleared))
}
function openFamily(){
 story=false;
 if(!unlocked())loadTour(0);
 else if(unlocked()===2&&!books[2].welcome)go('welcome');
 else go('family')
}
function nextTour(){
 if(!campaign)loadTour(1);
 else if(campaign===1)go('welcome');
 else openFamily()
}
function babyBook(){
 books[2].welcome=true;saveSlot(2);loadTour(2)
}
function welcome(){
 backdrop(0);box(0,0,640,360,'#161934bc');
 panel(42,18,556,322,'#231d3aef','#ffc6a4');
 glow(g,320,139,209,170,'#ffa980',.42);
 text('AFTER THE MATCH   /   ADELAIDE',320,34,11,gold);
 for(let i=0;i<16;i++)star(85+mod(i*79,470),70+mod(i*59,116),2+sin(t*2+i));
 g.drawImage(img.Mum,237,51,166,166);
 g.drawImage(img.Lu,145,98,104,104);g.drawImage(img.Harry,392,103,99,99);
 oval(320,199,68,13,'#1d18375c');
 g.drawImage(growth[0].front,264,108+2*sin(t*2),112,112);
 headline('WELCOME, BESSICA!',320,233,23,gold);
 text('Mum smiles. “Boys, meet your new little sister.”',320,252,12);
 text('Harry puts his first Dragons jumper beside her.',320,271,11,aqua);
 button(164,296,312,34,'START HER STORY   >>',babyBook)
}
Object.assign(pages,{family:familyScreen,welcome});

// The sheets share four directions, with a separate cache key for each outfit.
let growth,lions;
function familyArt(){
 function row(sheet,y,bottom){
  const views={},width=sheet.width/4;
  for(const [i,view] of ['front','profile','quarter','back'].entries()){
   views[view]=cutArt(sheet,round(width*i)+1,y,floor(width)-2,bottom-y)
  }
  return views
 }
 growth=[[0,309],[313,618],[621,909],[910,1254]].map(b=>row(img.growth,...b));
 lions={6:row(img.brothers,0,443),1:row(img.brothers,444,887)};
 names.push('Bessica');paint.push('#ec638f');sleeves.push('#822647');
 powers.push(['LION ROAR','Race through hits with a shield and a turbo.']);
 hues.push('#f796bf')
}
function bessicaAge(){
 const n=story&&campaign===2?stage:min(14,books[2].cleared);
 return n<2?1:n<5?2:n<9?3:n<13?4:5
}
function variant(id){
 if(id===17)return 7;
 if(story&&id===pick){
  if(!campaign)return stage<9||(stage===9&&state==='brief'&&!exchange)?7:stage>=11?6:0;
  if(campaign===1)return stage<5?7:stage>=11?6:0;
  if(stage>=5&&stage<=11)return 7;
  if(stage>=12)return 5
 }
 if(id===16)return bessicaAge();
 return story&&(campaign===1&&id===6||campaign===2&&(id===6||id===1))?6:0
}
function driverFace(id,view='front'){
 const v=variant(id);
 if(v===7)return squad[id][view];
 if(v===6)return lions[id][view];
 if(id===16)return growth[v===1?0:v===2?1:v===5?3:2][view];
 return castViews[view][id]
}
function special(id){return id>=16?id+6:id}
function finishFor(id){
 if(story&&id===pick)return fitted();
 const slot=drivers.indexOf(id);
 if(slot<0||slot>unlocked())return 0;
 const b=books[slot],stars=starCount(b),rank=parts.filter(p=>stars>=p[0]).length;
 return Number.isInteger(b.finish)&&b.finish>=0&&b.finish<=rank?b.finish:rank
}
