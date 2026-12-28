// Derive access from the three saves, including replayed stages and merged codes.
function fullCup(){return books.every(b=>b.cleared===15&&b.stars.length===15&&b.stars.every(m=>m===7))}
const circuitCount=()=>fullCup()?16:15;
const squad={};
function backyardArt(){
 function tile(sheet,i){
  const s=sheet.width/4,h=sheet.height/4;
  return cutArt(sheet,round(i%4*s)+2,round(floor(i/4)*h)+2,floor(s)-4,floor(h)-4)
 }
 for(let [row,id] of [17,2,6,1,16].entries()){
  if(id===2)continue;
  squad[id]={};
  for(let [i,key] of ['front','profile','quarter','back'].entries())
   squad[id][key]=row===4?tile(img.garden,i):tile(img.squad,row*4+i)
 }
 // Dad's separate front and profile sheet has tall cells. Centre each
 // painting at native scale in the square used by portraits and blink cels.
 const w=img.dad.width/2,h=img.dad.height;
 for(const [i,view] of ['front','profile'].entries()){
  const cell=surface(h,h);
  cell.getContext('2d').drawImage(cutArt(img.dad,i*w,0,w,h),floor((h-w)/2),0);
  castViews[view][2]=cell
 }
 img.Dad=castViews.front[2];
 names.push('Bessie');paint.push('#ff9137');sleeves.push('#302b27');
 powers.push(['FETCH!','Chase the ball with a turbo and pull in coins.']);hues.push('#ddff50');
 powers.push(['RED FOOTY','Bounces straight ahead. Line up your rival first.']);hues.push('#ff4545');
 for(let [i,key] of ['kennel','washing','shed','pickets','tennis','kibble','pool','slide','lemon','villa','wheelie','bounce'].entries())img[key]=tile(img.garden,i+4);
 const scene=img.sky15=surface(512,119),p=scene.getContext('2d');
 p.drawImage(img.horizon2,435,0,580,108,0,0,512,119);
 for(let [key,x,y,w] of [['villa',105,9,150],['lemon',350,-7,148],['washing',227,13,132],['kennel',18,24,100]])p.drawImage(img[key],x,y,w,w)
}
plans[15]='3,17 10,17 16,17 19,13 17,8 18,3 12,2 11,7 8,8 6,2 2,3 2,9 8,12 2,13';
routes.push({name:'BACKYARD',title:'Off the Leash',land:'#77ad49',color:'#ffdb55',road:'#b8834b',sectors:['PATIO','LEMON TREE','HILLS HOIST','SLIDE','DOG HOUSE','VEGGIE PATCH']});
roundRoute(routes[15],15);
horizons.push(2);
festivals.push(['Garden Party',.38,'garden','#0c715e','#ffef81',[-25,25,-12]]);
trackActs.push(['Fetch!','Catch a bouncing tennis ball for a magnet boost.','#f0ff66','#387747']);
function yardRoad(ctx,stamp,band){
 band(0,L,199,'#82b949');band(0,L,159,'#4e883d');band(0,L,134,'#f9eab7',[19,10]);
 band(0,L,124,'#835528');band(0,L,119,'#cc945d');
 for(let d of [-32,32])band(0,L,d===32?71:89,d===32?'#dda66b':'#bd814e');
 for(let f of [.02,.49]){
  band(f*L,(f+.075)*L,125,'#75422e');
  band(f*L,(f+.075)*L,120,'#b66346',[21,2])
 }
 for(let s=0;s<L;s+=5)stamp(s,0,()=>{
  ctx.fillStyle='#ffedaa6b';ctx.fillRect(0,rand(108)-54,rand(7),2);
  if(s%95===0){
   ctx.fillStyle='#673b29a8';let y=sin(s*.025)*13;
   for(let [x,d,r] of [[0,0,4],[5,-5,2],[8,0,2],[5,5,2]]){ctx.beginPath();ctx.arc(x,y+d,r,0,tau);ctx.fill()}
  }
 });
 const areas=[['villa','pickets','kibble'],['lemon','wheelie','bush'],['washing','pool','pickets'],['slide','bounce','pool'],['kennel','kibble','tennis'],['shed','bush','lemon']];
 const heights={villa:129,kennel:87,pickets:39,lemon:116,washing:95,pool:52,slide:100,bounce:94,kibble:33,shed:95,wheelie:61,bush:41,tennis:28};
 for(let s=0,j=0;s<L;s+=76,j++){
  let side=j%2?1:-1,kind=areas[floor(s/L*6)][floor(j/2)%3];
  scenery.push({...pos(s,side*(heights[kind]+72)),kind,h:heights[kind]});
  if(j%3===0)scenery.push({...pos(s,-side*105),kind:'flower',h:27})
 }
}
function bonusPage(){
 backdrop(15);box(0,0,W,H,'#0c19399a');panel(67,24,506,312,navy,gold);
 headline('135 STARS   /   FAMILY CHAMPION',320,57,20,gold);
 g.drawImage(img.sky15,78,79,484,113);
 idleDriver(17,255,201,120);drawDriver(17,2.7+.32*sin(t),1,393,201,116);
 headline('BESSIE & BACKYARD',320,224,24,white);
 text('Two new Quick Race picks. Catch the tennis balls for a boost!',320,249,11,aqua);
 button(90,280,260,38,'RACE AS BESSIE',()=>{story=false;pick=17;choose(15);start()});
 button(365,280,177,38,'HOME',()=>go('home'),white)
}
pages.bonus=bonusPage;
