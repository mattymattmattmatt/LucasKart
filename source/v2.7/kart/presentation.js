// Racing displays use the same type, navy outlines and slanted highlights as the marquee.
const midBlue='#243859',cyan='#77e9ff',navy='#101c37';
function headline(label,x,y,size,color=white,width=600,align='center'){
 if(state!=='race')return lettering(label,x,y,size*1.14,color,width,align);
 g.save();g.font='italic 1000 '+size+'px Arial, sans-serif';
 g.textAlign=align;g.textBaseline='middle';g.lineJoin='round';
 g.lineWidth=max(2,size*.13);g.strokeStyle='#0a1228';g.strokeText(label,x,y+1,width);
 g.fillStyle=color;g.fillText(label,x,y,width);g.restore()
}
function routePath(r,x,y,w,h){
 const pts=r.line;
 const scale=min(w,h)/1800;
 const project=p=>[x+(p.x-1024)*scale,y+(p.y-1024)*scale];
 const line=new Path2D();
 for(let j=0;j<pts.length;j+=16)line.lineTo(...project(pts[j]));
 line.closePath();
 return {line,project}
}
function mapStroke(path,colors){
 g.lineJoin='round';
 for(let [c,w] of colors){g.lineWidth=w;g.strokeStyle=c;g.stroke(path)}
}
function gridLights(){
 const n=Math.ceil(count);
 const lit=clamp(4-n,0,3);
 const go=count<=0;
 g.save();g.globalAlpha=go?clamp((.78-clock)*4,0,1):1;
 panel(233,51,174,52,'#0a1127f5','#7f95ad');
 for(let i=0;i<3;i++){
 let x=266+54*i,col=go?'#45ff99':'#ff3647';
 oval(x,77,20,20,'#050919');oval(x,77,16,16,i<lit?col:'#2a2632');
 if(i<lit){glow(g,x,77,33,33,col,.79);oval(x-4,71,7,4,'#fffdd479')}
 }
 if(go)headline('GO!',320,130,38,'#81ffb5');
 else{
 headline(n>3?'READY':n,320,133,38,gold);
 panel(103,303,434,39,'#09152aec','#38486c');
 text(padMode?'HOLD CROSS OR R2 TO ACCELERATE':touch?(tilting()?'TILT TO STEER':'DRAG TO STEER'):'HOLD  ↑  OR  W  TO ACCELERATE',320,309,11,white);
 text(padMode?'Left stick to steer    /    R1 to drift    /    Square to fire':touch?'Tap left to drift in a turn    /    Tap right to use an item':'Shift to drift    /    Space to use an item    /    P to pause',320,325,9,cyan)
 }
 g.restore()
}
function lapSplit(){
 let i=me.lap-1;
 if(i<0||i>1||i>=lapTimes.length||clock-lapTimes[i]>2.6)return;
 let split=lapTimes[i]-(lapTimes[i-1]||0);
 let delta=split-lapTimes[0];
 const y=(story?(secondRival?99:73):47)+(me.magnet||me.guard||me.sun?24:0);
 panel(10,y,146,24,navy,delta<0?cyan:midBlue);
 text('L'+(i+1)+'  '+time(split),18,y+7,9,white,'left');
 text(!i?'SPLIT':(delta>0?'+':'')+delta.toFixed(2),148,y+7,9,delta<=0?cyan:gold,'right')
}
// Heading-up route. Fit the entire course inside a constant rotation radius.
function drawMap(){
 const route=routes[course];
 if(!route.radar){
  let radius=1;
  for(let p of path)radius=max(radius,hypot(p.x-1024,p.y-1024));
  const scale=59/radius;
  const project=p=>[(p.x-1024)*scale,(p.y-1024)*scale];
  const outline=new Path2D();
  for(let i=0;i<L;i+=12)outline.lineTo(...project(path[i]));
  outline.closePath();route.radar={outline,project}
 }
 const {outline,project}=route.radar;
 g.save();g.translate(75,284);
 glow(g,0,0,91,84,'#060e23',.44);
 g.save();g.rotate(-Math.PI/2-me.heading);
 mapStroke(outline,[['#081028bb',5.2],['#ffffff',2.5]]);
 g.save();g.translate(...project(at(0)));g.rotate(at(0).a);
 g.fillStyle='#0d1831';g.fillRect(-2,-5,4,10);g.fillStyle=white;g.fillRect(-1,-4,2,8);g.restore();
 // Keep a tight pack readable, drawing the campaign rival last.
 const occupied=[project(pos(me.s,me.x))];
 for(let c of cars){
  if(c===me||c.done)continue;
  let [x,y]=project(pos(c.s,c.x));
  for(let pass=0;pass<3;pass++)for(let [u,v] of occupied){
   const d=hypot(x-u,y-v);
   if(d<6){const a=d>.01?atan2(y-v,x-u):c.id*2.4;x=u+6*cos(a);y=v+6*sin(a)}
  }
  occupied.push([x,y]);
  oval(x,y,4.2,4.2,navy);oval(x,y,3.25,3.25,paint[c.id]);
  if(c.player){oval(x,y,6,6,navy);oval(x,y,4.9,4.9,split.color(c.player))}
  if(featured(c)){g.beginPath();g.arc(x,y,4.7,0,tau);g.strokeStyle='#ffdb70';g.lineWidth=1.4;g.stroke()}
 }
 g.translate(...occupied[0]);g.rotate(Math.PI/2+me.heading);
 const arrow=new Path2D('M0 -8L6 6L0 3L-6 6Z');
 g.lineWidth=3;g.lineJoin='round';g.strokeStyle=navy;g.stroke(arrow);g.fillStyle=split.active?split.color(me.player):'#ffdc47';g.fill(arrow);
 g.restore();g.restore()
}
function confetti(age){
 if(age>3)return;
 g.save();g.globalAlpha=min(1,3-age);
 for(let j=0;j<84;j++){
 let u=j%2?1:-1,r=j*131%97/97;
 let x=320+u*(313-age*(36+r*154)),y=268-age*(348+144*sin(j*7))+age*age*163;
 if(y<0||y>360||abs(x-320)<218&&y>50&&y<313)continue;
 g.save();g.translate(x,y);g.rotate(j+age*7);box(-3,-1,6,3,[gold,cyan,red,white][j%4]);g.restore()
 }
 g.restore()
}
let finishAt=0,oldBest=0,finishPlace=0;
function quickResult(){
 const laps=lapTimes.map((v,i)=>v-(lapTimes[i-1]||0)),fast=laps.indexOf(min(...laps));
 const recordSet=!oldBest||clock<oldBest;
 panel(61,22,518,316,'#0c1a34f7','#77bed8');
 headline(routes[course].name,89,50,17,white,254,'left');
 text(recordSet?'NEW BEST TIME':'QUICK RACE',547,44,11,gold,'right');
 line(87,71,553,71,'#41617e');
 glow(g,193,158,122,101,paint[pick],.48);
 oval(193,199,70,9,'#040c1caa');
 drawDriver(pick,2.76+.27*sin((t-finishAt)*1.8),0,193,213,139);
 headline(ordinal(finishPlace)+'   '+names[pick],193,232,23,gold,204);
 g.drawImage(coinFace(0),93,245,21,21);
 text(me.run.total+'/'+coinLimit+' COINS',118,250,10,gold,'left',false,64);
 line(190,248,190,262,'#547895',.85);
 text(coinBonus()+' TOP SPEED',198,250,10,cyan,'left',false,94);
 for(let i=0;i<3;i++){
 let y=87+33*i;
 panel(310,y,243,28,i===fast?'#17414f':midBlue,i===fast?cyan:midBlue);
 text('LAP '+(i+1),323,y+8,10,white,'left');
 if(i===fast)text('FASTEST',422,y+9,8,cyan);
 text(time(laps[i]),541,y+7,12,white,'right')
 }
 text('TOTAL',319,198,12,white,'left');headline(time(clock),541,205,23,gold,157,'right');
 text(oldBest?'Previous best   '+time(oldBest):'First recorded run',431,233,10,cyan);
 button(87,278,147,40,'RETRY',start);
 button(243,278,152,40,'CIRCUITS',()=>go('courses'),aqua);
 button(404,278,150,40,'DRIVERS',quick,white);
 if(finishPlace<=3||recordSet)confetti(t-finishAt)
}

function stageRecap(){
 if(dualFinal())return 'Beat both brothers. Watch for bins behind Harry and save a boost to get past Lu.';
 if(campaign&&stage===14)return 'Move across before Lu kicks. Drift out of the turn to get the jump on him.';
 const missed=coinLimit-me.run.total;
 const behind=rival.finishTime?clock-rival.finishTime:0;
 if(behind>0&&behind<.5)return "Less than half a second! Save your turbo for the final straight and fire as you exit the bend.";
 if(stage===14)return "Harry drops his bin behind him. Approach from the side, then cut inside him on the bend.";
 if(stats.off>5)return "Try an earlier turn. Keep the tyres on the racing surface and straighten up as the corner opens.";
 if(!stats.drifts)return "Start a drift while turning. When the sparks go gold, release for a boost out of the corner.";
 if(stats.hoops<3)return "Follow the turquoise hoops. Three in a lap give you a turbo, and the line changes next lap.";
 if(missed>12)return "Missed a coin? It'll be in the same spot next lap. Every fifth coin gives you a turbo.";
 return "Carry your speed through the corners. Try the inside line and keep a boost for the run home."
}
// A sharp reflection travels along the lamp row as the camera approaches.
function gantry(x,y,k){
 for(let s of [-1,1]){
 let u=x+s*76*k;
 box(u-3*k,y-70*k,6*k,70*k,'#112041');
 box(u-2*k,y-70*k,4*k,70*k,'#ccd4e1');
 box(u-k,y-70*k,k,70*k,'#fff6df');
 for(let i=0;i<5;i++)box(u-3*k,y-(5+i*9)*k,6*k,4*k,i%2?cyan:red)
 }
 if(k>5||y-52*k<0)return;
 g.save();g.translate(x,y);g.scale(k,k);
 panel(-81,-73,162,21,navy,night?cyan:gold);
 for(let s of [-1,1]){
 check(s<0?-76:47,-68,6,4.8);
 for(let i=0;i<6;i++){
 let u=s*(49+i*4.7);
 oval(u,-55,1,1,'#ffe591');
 if(i===floor(mod(t*13,6)))glow(g,u,-55,6,6,'#ffcf69')
 }
 }
 if(!marquee)marquee=buildMarquee();
 g.drawImage(marquee,-40,-74,80,23);g.restore()
}
function trackAtmosphere(){
 if(course!==1&&course!==4&&course!==8&&course!==14)return;
 const celebration=course===14;
 if(celebration&&!weather.finale)return;
 // Inside the tree line small flecks travel outwards past the camera.
 const palette=celebration?[gold,'#ff4464',cyan]:course===8?['#ffbcda','#fff6ea','#fea6d1']:['#ffd679','#fff7da','#bad565'];
 g.save();
 for(let i=0;i<22;i++){
 const u=mod(i*.618+t*.095+me.s/510,1),side=i%2?1:-1;
 let x=320+side*(97+i*9%120+u*u*232)+12*sin(t+i);
 let y=28+mod(i*77,98)+u*u*165;
 if(x<0||x>640)continue;
 g.save();g.translate(x,y);g.rotate(t*2+i);
 g.globalAlpha=(celebration?.8*weather.finale:.53+.27*weather.gust)*sin(u*Math.PI);
 oval(0,0,1+u*3,.6+u,palette[i%3]);g.restore()
 }
 g.restore()
}
