// Two local controllers, one race simulation. Device IDs stay with their
// seats, including when the first pad drops out and gets a new Bluetooth ID.
const split=(()=>{
 const blank=()=>({mask:0,x:0,y:0,gas:0,brake:0,dir:0,repeatAt:0});
 const ids=[-1,-1],inputs=[blank(),blank()],picks=[6,1],locked=[false,false];
 const color=seat=>seat===1?'#ffcc4d':'#69eeff';
 const available=()=>ids.every(id=>id>=0);
 let active=false;
 function reset(){
  inputs[0]=blank();inputs[1]=blank()
 }
 function changed(a,b){
  if(a===ids[0]&&b===ids[1])return;
  const live=[...new Set([a,b].filter(i=>i>=0))];
  if(ids.filter(i=>i>=0).length===live.length&&live.every(i=>ids.includes(i)))return;
  const before=available();
  const next=ids.map(id=>live.includes(id)?id:-1);
  for(const id of live)if(!next.includes(id))next[next.indexOf(-1)]=id;
  if(!active&&next[0]<0)next.reverse();
  if(state==='race'&&(active||ids[0]>=0&&next[0]!==ids[0]))pause();
  for(let i=0;i<2;i++){
   if(ids[i]===next[i])continue;
   ids[i]=next[i];inputs[i]=blank();
   if(!i)padMask=padX=padY=trigger=brakeTrigger=navDirection=0
  }
  if(!live.length&&!active){
   padReset();padMode=isTV
  }
  if(before!==available()&&(active||state==='home')){
   buttons=[];focusPage='';navDirection=0;
   if(state==='home')padFocus=-1
  }
 }
 function open(){
  if(!available())return go('home');
  active=true;story=false;padMode=true;
  if(picks[0]>=rosterSize())picks[0]=6;
  if(picks[1]>=rosterSize()||picks[0]===picks[1])picks[1]=picks[0]===1?6:1;
  selectDrivers()
 }
 function selectDrivers(){
  locked.fill(false);
  for(const input of inputs)input.dir=0;
  go('versus')
 }
 function leave(){
  if(!active)return;
  active=false;locked.fill(false);
  if(ids[0]<0&&ids[1]>=0){ids.reverse();inputs.reverse()}
  padMode=isTV||ids[0]>=0;
  padMask=inputs[0].mask;padX=padY=trigger=brakeTrigger=navDirection=0
 }
 function back(){
  if(!available()||state==='versus')return go('home');
  if(state==='courses')return selectDrivers();
  if(state==='end')return go('courses');
  pause()
 }
 function move(i,dir){
  if(locked[i])return;
  const cols=driverCols(),n=rosterSize(),v=picks[i];
  if(dir>=14)picks[i]=mod(v+(dir===15?1:-1),n);
  else{
   const col=v%cols,rows=1+floor((n-1-col)/cols);
   picks[i]=col+cols*mod(floor(v/cols)+(dir===13?1:-1),rows)
  }
  menuTick(i?1.14:.95)
 }
 function repeat(now){
  for(let i=0;i<2;i++){
   const p=inputs[i];
   let dir=[12,13,14,15].find(n=>p.mask&(1<<n))||0;
   if(!dir&&max(abs(p.x),abs(p.y))>.55)dir=abs(p.x)>abs(p.y)?(p.x<0?14:15):(p.y<0?12:13);
   if(dir&&(dir!==p.dir||now>=p.repeatAt)){
    move(i,dir);p.repeatAt=now+(dir===p.dir?145:355)
   }
   p.dir=dir
  }
 }
 function ready(i){
  if(locked[i])return;
  if(locked[1-i]&&picks[0]===picks[1]){tone(145,.14,'triangle',.08);return}
  locked[i]=true;
  menuConfirm(i?1.15:.92);
  if(locked[0]&&locked[1]){
   pick=picks[0];padMask=inputs[0].mask;
   navDirection=0;go('courses')
  }
 }
 function event(id,mask,x,y,gas,brake){
  if(id<0){
   if(!active)padInput(mask,x,y,gas,brake);
   else if(!available()&&mask&2)go('home');
   return
  }
  const i=ids.indexOf(id);
  if(i<0)return;
  const p=inputs[i],edges=mask&~p.mask;
  p.mask=mask;p.x=x;p.y=y;p.gas=gas;p.brake=brake;
  if(!active){
   if(!i)padInput(mask,x,y,gas,brake);
   return
  }
  if(!available()){
   if(edges&2)go('home');
   return
  }
  if(state==='versus'){
   // Android sometimes delivers both edges of a tap between frames.
   repeat(performance.now());
   if(edges&2){
    if(locked[i])locked[i]=false;
    else if(!i)go('home')
   }else if(edges&1)ready(i);
   return
  }
  if(state==='race'||(state==='pause'&&(edges&514))){
   if(!i){padMask=mask;padX=padY=0}
   if(edges&514){pause();return}
   if(edges&4&&count<=0)use(cars[i]);
   if(edges&8)returnToRoad(cars[i]);
   return
  }
  // The first seat navigates circuit selection, pause and rematch.
  if(!i)padInput(mask,x,y,gas,brake)
 }
 function playerCard(i){
  const id=picks[i],col=color(i+1),x=i?456:20,y=68,w=164,h=227;
  const p=cutPanel(x,y,w,h,10),cx=x+w/2,ability=special(id);
  const taken=locked[1-i]&&picks[0]===picks[1];
  g.save();g.clip(p);
  postcard([9,2,13,12,4,8,0,6,5,10,14,11,3,7,13,9,8,15][id],x,y,w,147);
  wash(g,x,y,w,147,['#081025ba','#10285600','#0e1a35eb']);
  glow(g,cx,173,86,58,paint[id],.5);
  glow(g,cx,191,72,16,'#071126',1);
  drawDriver(id,(i?-1:1)*(2.56+.38*sin(t*.93+i*.4)),POSE.idle,cx,203,117);
  wash(g,x,201,w,94,['#172e52','#0c162f','#070f23']);
  box(x,y,w,23,col);slashes(x+w-14,y,23,'#11265448',3);
  text('PLAYER '+(i+1),cx,74,12,navy);
  line(x,201,x+w,201,col,1.5);
  lettering(names[id].toUpperCase(),cx,217,21,white,146);
  icon(ability,x+20,245,27);
  text(powers[ability][0],x+39,239,10.5,col,'left',false,117);
  const tag=locked[i]?'READY!':taken?'TAKEN':'CROSS  /  READY';
  box(x,266,w,29,locked[i]?col:'#152d51');
  text(tag,cx,274,12,locked[i]?navy:taken?red:white);
  g.restore();frameEdge(p,false,col);streak(cx+43*sin(t*2),y,28)
 }
 function drivers(){
  screenHead('2 PLAYER','CHOOSE YOUR DRIVERS');
  text('P1   /   LEFT',498,22,10.5,color(1));text('P2   /   RIGHT',585,22,10.5,color(2));
  const cols=driverCols(),n=rosterSize(),wide=cols===6;
  const cell=wide?43:59,w=cell-5,h=wide?69:53;
  for(let id=0;id<n;id++){
   const x=320+(id%cols-cols/2)*cell+2.5,y=70+floor(id/cols)*(wide?77:58);
   const p=cutPanel(x,y,w,h,5),focus=picks.indexOf(id);
   g.save();g.clip(p);wash(g,x,y,w,h,[paint[id],'#142742']);
   const d=min(h+1,w+4);
   g.drawImage(driverFace(id),x+(w-d)/2,y+(h-d)/2+2,d,d);
   g.restore();frameEdge(p,false,focus<0?'#547097':color(focus+1));
   for(let i=0;i<2;i++)if(picks[i]===id){
    const col=color(i+1);
    g.save();g.lineWidth=2.5;g.strokeStyle=col;g.stroke(p);g.restore();
    const tx=i?x+w-20:x,ty=i?y+h-15:y;
    box(tx,ty,20,15,col);text('P'+(i+1),tx+10,ty+3,9,navy)
   }
  }
  playerCard(0);playerCard(1);
  text('Stick or D-pad to choose     /     Cross to lock in     /     Circle to go back',320,310,11.5,white);
  text('Both ready?  Player 1 picks the circuit.',320,333,10.5,cyan)
 }
 function missing(){
  screenHead('2 PLAYER','CONTROLLER DISCONNECTED');
  const message=ids.every(id=>id<0)?'RECONNECT BOTH PADS':'RECONNECT PLAYER '+(ids[0]<0?1:2);
  panel(89,99,462,153,'#0a1735ee',cyan);
  lettering(message,320,143,28,white,416);
  text(state==='pause'?'Race paused. Your karts are right where you left them.':'Your selections are saved for this race.',320,174,12,cyan);
  text('Circle or TV Back to return home',320,211,11,gold)
 }
 function marker(c,x,y,k){
  if(k<.62||x<140||x>500)return;
  const col=color(c.player),top=y-22*k-16;
  panel(x-12,top,24,15,navy,col);
  text('P'+c.player,x,top+3,9,col)
 }
 function hudFor(c){
  const col=color(c.player),r=c.run;
  if(r.flash>0){g.globalAlpha=r.flash;box(0,0,320,H,red);g.globalAlpha=1}
  if(c.boost)for(let j=0;j<18;j++){
   const a=j*2.4,d=mod(j*37+clock*400,92)+111;
   line(160+cos(a)*d,153+sin(a)*d*.77,160+cos(a)*(d+21),153+sin(a)*(d+21)*.77,'#ffffef79',1.4)
  }
  if(prefs.radar&&count<=0){
   g.save();g.translate(52,275);g.scale(.69,.69);g.translate(-75,-284);
   drawMap();g.restore()
  }
  wash(g,0,0,320,32,['#20375b','#09142c']);
  box(0,30,320,1,col);box(0,0,34,30,col);text('P'+c.player,17,8,13,navy);
  text(names[c.id].toUpperCase(),42,9,11.2,white,'left',false,77);
  headline(ordinal(rank(c)),151,15,20,col,48);
  text('LAP '+min(c.lap+1,3)+'/3',211,9,10.7,white);
  const radius=10+3*clamp(1-(clock-r.lastCoinAt)/.37,0,1);
  g.drawImage(coinFace(0),262-radius,15-radius,radius*2,radius*2);
  text(r.total+'/'+coinLimit,293,8,10.8,gold,'center',false,37);
  wash(g,0,326,320,34,['#142849','#07142b']);
  box(0,326,320,1,col);
  if(c.hold){
   icon(c.item,21,343,30);
   text(powers[c.item][0]+(c.charges>1?'  x2':''),42,338,10.5,white,'left',false,140)
  }else{
   for(let j=0;j<5;j++)box(11+17*j,340,14,6,j<r.total%5||r.total===coinLimit?gold:'#4a6181');
   text(coinBonus(c)+' SPEED',103,338,9.8,gold,'left')
  }
  const duration=c.magnet||c.guard||c.sun;
  const status=duration?(c.magnet?'MAGNET':c.sun?'SUN':'GUARD')+' '+Math.ceil(duration)+'s':c.boost?'TURBO':time(clock);
  text(status,307,337,11.5,duration||c.boost?col:white,'right');
  if(count>0||clock<.8){
   g.save();g.translate(160,182);g.scale(.69,.69);g.translate(-320,-180);
   gridLights();g.restore()
  }else if(abs(c.x)>61||abs(c.yaw)>1.16){
   const left=abs(c.yaw)>1.16?c.yaw>0:c.x>0;
   panel(65,55,190,24,navy,red);
   text(abs(c.yaw)>1.5||abs(c.x)>79?'TRIANGLE  /  RESET':left?'<<  TURN LEFT':'TURN RIGHT  >>',160,62,10.3,gold)
  }else if(r.noticeLeft>0){
   panel(28,40,264,23,'#07132cee',col);
   text(r.notice,160,46,10.3,white,'center',false,250)
  }
  if(c.drift){
   const ready=c.drift>.78;
   panel(109,302,102,16,navy,ready?gold:cyan);
   if(ready)text('RELEASE R1',160,306,8.8,gold);
   else box(114,308,round(92*c.drift/.78),5,cyan)
  }
 }
 function finished(c){
  const col=color(c.player);
  postcard(course,0,0,320,H);
  wash(g,0,0,320,H,['#050f29ad','#0b153979','#030e25ef']);
  check(0,0,32,10);check(0,340,32,10);
  headline('P'+c.player+'   /   FINISHED',160,65,27,col);
  drawDriver(c.id,2.58+.24*sin(t*1.8),POSE.idle,160,227,155);
  headline(ordinal(rank(c))+'     '+time(c.finishTime),160,254,25,white);
  text('Waiting for Player '+(3-c.player),160,292,12,col,'center',true)
 }
 function draw(){
  // Physics, items and effects advance once in update(). Only the camera
  // and view-dependent drawing change between these two clipped passes.
  const primary=me;
  for(let i=0;i<2;i++){
   g.save();
   try{
    me=cars[i];
    g.translate(i*320,0);g.beginPath();g.rect(0,0,320,H);g.clip();
    if(me.done){finished(me);continue}
    g.save();
    g.translate(160,179);g.scale(.84,.84);g.translate(-320,-180);
    world();
    g.restore();
    hudFor(me)
   }finally{g.restore();me=primary}
  }
  box(318,0,4,H,'#070f24');box(318,0,1,H,color(1));box(321,0,1,H,color(2))
 }
 function scoreCard(c,ended,win){
  const x=c.player===1?24:327,y=72,w=289,h=182;
  const col=color(c.player),p=cutPanel(x,y,w,h,10);
  g.save();g.clip(p);
  postcard(course,x,y,w,h);
  wash(g,x,y,w,h,['#0e153fcb','#06102a82','#050d25fc']);
  box(x,y,36,29,col);text('P'+c.player,x+18,y+8,12,navy);
  lettering(names[c.id].toUpperCase(),x+46,y+15,18,white,133,'left');
  if(ended&&win)text('WINNER',x+w-12,y+10,11,gold,'right',true);
  drawDriver(c.id,(c.player===1?1:-1)*(2.46+sin(t*.86)*.28),POSE.idle,x+73,210,115);
  const u=x+210;
  lettering(ordinal(rank(c)),u,137,35,col,115);
  text(c.done?time(c.finishTime):'LAP '+(c.lap+1)+' / 3',u,163,15,white,'center',true);
  box(x,207,w,47,'#09152cdd');
  text(c.run.total+' COINS     /     '+coinBonus(c)+' TOP SPEED',x+w/2,215,10.5,col);
  const bestLap=min(...c.run.laps.map((v,i)=>v-(c.run.laps[i-1]||0)));
  text(ended?'BEST LAP    '+time(bestLap):c.hold?'SQUARE   /   '+powers[c.item][0]:'R1   /   DRIFT',x+w/2,234,10.5,white);
  g.restore();frameEdge(p,false,col)
 }
 function overlay(){
  const ended=state==='end';
  screenHead(ended?'RACE RESULTS':'PAUSED','2 PLAYER    /    '+routes[course].name);
  const diff=ended?cars[0].finishTime-cars[1].finishTime:0;
  scoreCard(cars[0],ended,diff<0);scoreCard(cars[1],ended,diff>0);
  if(ended){
   const gap=abs(diff);
   text(!gap?'DEAD HEAT':names[cars[diff<0?0:1].id]+' wins the duel by '+(gap<.001?'less than 0.001':gap.toFixed(3))+'s',320,267,12,white,'center',true);
   confetti(t-finishAt)
  }else text('Either player can press Options to resume',320,267,11.8,white);
  const labels=ended?['REMATCH','CIRCUITS','DRIVERS','HOME']:['RESUME','RESTART','CIRCUITS','HOME'];
  const actions=ended?[start,()=>go('courses'),selectDrivers,()=>go('home')]:[pause,start,()=>go('courses'),()=>go('home')];
  for(let i=0;i<4;i++)button(24+i*150,292,141,38,labels[i],actions[i],i===0?gold:i===3?white:cyan);
  text('PLAYER 1   /   MENU CONTROLS',320,341,8.6,cyan)
 }
 return {get available(){return available()},get active(){return active},
  inputs,picks,changed,reset,event,open,leave,selectDrivers,drivers,repeat,back,
  missing,draw,marker,color,overlay}
})();
pages.versus=split.drivers;
// These are also the entry points used by the offline Android TV WebView.
function padsChanged(a,b){split.changed(a,b)}
function padEvent(id,mask,x=0,y=0,gas=0,brake=0){split.event(id,mask,x,y,gas,brake)}
