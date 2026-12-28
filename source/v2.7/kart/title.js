function home(){titleScene.draw()}
const titleScene=(()=>{
 const storageKey=SAVE+'.titleDriver';
 let revealAt=-100,revealSide=1,entered=0,leaving=null,choice=-1,lit=0,brandShine,arrived=0,hover=-1;
 const sat=v=>clamp(v,0,1),smooth=v=>sat(v)**2*(3-2*sat(v));
 function active(){
  if(choice>=0&&choice<=unlocked())return choice;
  // A newly unlocked story takes priority over the previous completed one.
  try{
   let last=JSON.parse(localStorage.getItem(storageKey));
   if(last&&last.open===unlocked()&&drivers[last.slot]&&last.slot<=unlocked())return last.slot
  }catch{}
  return unlocked()
 }
 function remember(slot){
  choice=slot;
  try{localStorage.setItem(storageKey,JSON.stringify({slot,open:unlocked()}))}catch{}
 }
 function enter(){
  revealAt=-100;
  choice=-1;choice=active();entered=t;leaving=null;hover=-1;
  focusPage='';padFocus=-1;arrived=0;
  if(!marquee)marquee=buildMarquee()
 }
 function fromFamily(n){
  if(n>unlocked()||n<0)return;
  go('home');if(state!=='home')return;
  choice=n;launch(n,true)
 }
 function launch(slot,fromPicker=false){
  if(leaving||state!=='home'||slot>unlocked())return;
  const ready=unlocked()===2?1.60:1.17;
  // A prompt press shortens the approach, but never skips the chosen kart.
  if(!fromPicker)entered=min(entered,t-ready+.36);
  leaving={slot,at:max(t,entered+ready)+(fromPicker?.14:0),played:0};
  buttons=[];keys={};fingers={};hover=-1
 }
 function next(){
  const slot=leaving.slot;
  revealAt=t;revealSide=slot===1?-1:1;
  leaving=null;
  if(slot===-2){split.open();return}
  if(slot<0){showDrivers();return}
  if(slot===2&&!books[2].welcome){go('welcome');return}
  loadTour(slot)
 }
 function focus(){
  if(!padMode||!buttons.length)return;
  if(focusPage!=='home'||!buttons[padFocus]){focusPage='home';padFocus=0;navDirection=0}
 }
 function navigate(dir){
  if(leaving||!buttons.length)return;
  const idx=max(0,padFocus),n=split.available?3:2;
  const top=n===3?[0,1,2]:[0,1],bottom=buttons.length===n+3?[n,n+2,n+1]:[n,n+1];
  const row=idx<n?top:bottom;
  let to=idx;
  if(dir===14||dir===15)to=row[clamp(row.indexOf(idx)+(dir===15?1:-1),0,row.length-1)];
  else if((dir===12&&idx>=n)||(dir===13&&idx<n)){
   const other=idx<n?bottom:top;
   const distance=i=>abs(buttons[i].x+buttons[i].w/2-buttons[idx].x-buttons[idx].w/2);
   to=other.reduce((a,b)=>distance(a)<=distance(b)?a:b)
  }
  if(to!==idx){focusOn(to);menuTick()}
 }
 function key(code){
  if(leaving)return;
  const d=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(code);
  if(d!==-1){
   padMode=true;
   if(padFocus<0)padFocus=0;
   focusPage='home';padMove(12+d);return
  }
  if(code==='KeyS')go('options');
  else if(code==='KeyQ')quick();
  else if(code==='KeyF'&&unlocked())openFamily();
  else if(code==='Enter'||code==='Space')(buttons[padFocus]?.fn||openStory)()
 }
 canvas.addEventListener('pointermove',e=>{
  if(state!=='home'||padMode||e.pointerType!=='mouse')return;
  let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;
  hover=buttons.findIndex(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h)
 });
 canvas.addEventListener('pointerleave',()=>hover=-1);
 // Ambient light on the track. All particles have stable positions across frames.
 function stadium(age){
  // Place the horizon behind the rear axle, retaining road below the controls.
  const plate=img.gridDusk;
  g.drawImage(plate,0,0,plate.width,800,0,-33,W,274);
  g.drawImage(plate,0,799,plate.width,plate.height-799,0,240,W,121);
  glow(g,321,170,76,46,'#ffb443',.65+.1*sin(t*1.5));
  for(let side of [1,-1]){
   let u=side>0?598:141;
   glow(g,u,side>0?33:37,37,32,'#bcddff',.45+.1*sin(t*4+side));
   for(let j=0;j<10;j++){
    const a=mod(t*.78+j*.618+side*.3,1),r=1-smooth(a*13);
    if(r>0){
     const x=320+side*(88+mod(j*121+floor(t*.78+j*.618+side*.3)*83,226)),y=181-mod(j*7,15);
     glow(g,x,y,r*9,r*8,'#eaffff',.81);glow(g,x,y,r*14,1,'#ffffff',.66)
    }
   }
  }
  for(let j=1;j<47;j++){
   const u=mod(j*.634+t*(.024+.002*(j%5)),1),v=mod(j*.746+t*(.045+.004*(j%7)),1);
   let x=u*720-40+sin(j+t*1.55)*18,y=v*260-12;
   if(abs(x-320)<58&&y>119)continue;
   g.save();g.translate(x,y);g.rotate(j+.86*t);g.globalAlpha=sin(v*Math.PI)*.87;
   box(-1.7,-.9,3.4*(1+j%3*.28),1.7*cos(4*t+j),['#ff6d63','#ffdb6a','#ffffff','#6eefff'][j%4]);g.restore()
  }
 }
 function mark(age,exit){
  const r=sat(age/.92),s=.915-.17*(1-r)**3+.061*sin(r*3*Math.PI)*(1-r)-.22*exit;
  g.save();g.globalAlpha=1-exit;g.translate(320,66+1.4*sin(t*1.86)-exit*29);g.scale(s,s);
  g.drawImage(marquee,-218,-64,436,128);
  // A specular pass is clipped to the painted outline, including letter counters.
  const phase=mod(age+.1,6.7)/1.46;
  if(phase<1){
   if(!brandShine)brandShine=surface(872,256);
   const p=brandShine.getContext('2d'),x=phase*1160-150;
   p.clearRect(0,0,872,256);p.drawImage(marquee,0,0,872,256);
   p.globalCompositeOperation='source-in';
   let m=p.createLinearGradient(x-95,0,x+96,60);
   for(let [f,c] of [[0,0],[.34,.16],[.48,.5],[.53,.5],[.71,.04],[.76,.32],[.85,.18],[1,0]])m.addColorStop(f,'rgba(255,255,255,'+c+')');
   p.fillStyle=m;p.fillRect(0,0,872,256);p.globalCompositeOperation='source-over';
   g.drawImage(brandShine,-218,-64,436,128)
  }
  for(let [x,y,k] of [[-147,-38,.2],[42,-50,2],[134,-24,4],[182,10,6]]){
   let a=max(0,cos(1.39*t-k))**20;
   if(a<.02)continue;
   g.save();g.translate(x,y);g.rotate(.42*t);glow(g,0,0,19*a,19*a,'#ffeed0',.8);
   g.fillStyle='#fff';g.scale(a,a);
   g.fill(new Path2D('M-10 0Q-1 -1 0 -14Q1 -1 10 0Q1 1 0 14Q-1 1 -10 0'));g.restore()
  }
  g.restore()
 }
 // The reflection bends across the three contact points on the road.
 const roadMirror=surface(500,196),water=roadMirror.getContext('2d');
 function reflect(a){
  water.clearRect(0,0,500,196);
  for(let i=0;i<3;i++){
   const x=[0,34,115][i],w=[34,81,135][i],slope=[0,24/81,-29/91][i];
   const intercept=[151,151-34*slope,175-115*slope][i];
   water.save();water.setTransform(1,1.62*slope,0,-.62,0,2*(intercept*1.62-130));
   water.drawImage(a,2*x,0,2*w,372,2*x,0,2*w,372);water.restore()
  }
  water.globalCompositeOperation='destination-in';
  wash(water,0,0,500,196,['#ffffffac','#ffffff8c','#ffffff49','#ffffff00']);
  water.globalCompositeOperation='source-over';
  for(let i=0;i<96;i+=3){
   const u=sin(i*2.53+4*t)*.008*i+sin(i*.86-t*3)*1.08;
   g.drawImage(roadMirror,0,i*2,500,6,u,130+i,250,3)
  }
 }
 function spray(x,y,col,power,dry){
  g.save();g.translate(x,y);
  for(let j=0;j<22;j++){
   const v=mod(t*1.82+j*.628,1),a=(1-v)*power;
   let x=-v*(40+j%6*17),y=-v*(j%8*5+6)+23*v*v;
   g.globalAlpha=a;
   glow(g,x,y,4+v*21,3+v*16,dry?'#ffa256':'#f2eeff',.44);
   line(x,y,x+4+v*12,y+v*3,j%3?col:'#fff1ad',j%4===0?1.3:.65)
  }
  g.restore()
 }
 function sprint(age,run){
  const u=sat((age-.51)/1.03);
  if(!u)return;
  const arrive=smooth(u),brake=sin(Math.PI*sat((u-.69)/.31));
  const throttle=sin(Math.PI*sat(run/.31)),advance=sat((run-.14)/.85);
  // Fixed vanishing point. All four contact patches travel down the same lane.
  const d=(.13+.87*arrive+.046*brake-.044*throttle)/(1-.902*advance**1.92);
  const y=192+72*d,boost=max(throttle,advance);
  if(u<.72&&!(arrived&4)&&takes.has(80)){
   arrived|=4;passSound(80,.44,1.39,0,0)
  }
  g.save();g.globalAlpha=sat(u*5);
  if(advance>.11){
   for(let j=0;j<33;j++){
    const r=mod(.19*j+t*1.9,1),a=j*2.4;
    const x=cos(a)*447,y=sin(a)*310;
    line(320+x*(.58+r),190+y*(.58+r),320+x*(.68+r+advance*.29),190+y*(.68+r+advance*.29),j%3?'#fff0c474':'#ff8abe86',advance*2.1)
   }
  }
  g.translate(320,y);g.scale(d,d);
  const spring=2.6*brake-.8*throttle+.35*sin(t*25);
  const roll=mod(22*(1-arrive)-advance**2*25,1);
  if(d<1.65){
   g.save();g.globalAlpha*=.31*sat((1.65-d)/.48);g.beginPath();g.rect(-90,0,180,76);g.clip();
   g.scale(1,-.65);centreKart(d,roll,spring,boost);g.restore()
  }
  glow(g,0,-4,117,23,'#0b0923',1);glow(g,0,-5,91,14,'#0c0a22',1);
  for(let side of [-1,1]){
   g.save();g.scale(side,1);
   glow(g,65,0,24,5,'#07081e',1);glow(g,33,22,10,27,'#ffc388',.45);
   if(boost+brake>.02){g.scale(-1,1);spray(-70,-6,'#ffa6cc',max(boost,brake),run>=0)}
   g.restore()
  }
  centreKart(d,roll,spring,boost);g.restore()
 }
 function racer(id,age,run,small){
  const harry=id===1,dir=harry?-1:1;
  const offset=harry?.18:0;
  const travel=sat((age-offset)/.94);
  if(!travel)return;
  const speed=(1-travel)**2,brake=sin(Math.PI*sat((travel-.56)/.44));
  const car=coverCar(id),clock=age-offset,move=sat((run-.16)/.66);
  const launch=move*move*(1.55-.55*move);
  const throttle=sin(Math.PI*sat(run/.32));
  const still=run<0?0:1;
  let push=launch*795-throttle*7;
  // Stagger the two lanes so that both noses remain visible in a drag start.
  const near=leaving?.slot<0&&harry?-.32:1;
  const slot=small?115:145;
  const settle=travel===1?sin((clock-.94)*21)*Math.exp(-6*(clock-.94)):0;
  const x=320+dir*(slot-320-353*(1-travel)**2.36+push+brake*5);
  const k=(small?.765:.904)*(.68+.32*travel)*(1+launch*.36*near);
  const y=(small?249:262)-25*(1-travel)+near*(launch*89+34*sin(launch*Math.PI));
  if(x<-214||x>854)return;
  if(travel>.19&&!(arrived&(1<<drivers.indexOf(id)))&&takes.has(80)){
   arrived|=1<<drivers.indexOf(id);
   if(run<0&&travel<.78)passSound(80,.43,harry?1.35:1.22,-dir*.73,-dir*.2)
  }
  const lean=.093*brake+.045*settle-.098*throttle+.14*move;
  const spring=2.7*brake-1.1*settle+1.2*throttle+.31*sin(22*t+id);
  const a=car.draw((x-slot)*dir/28+throttle,lean,spring,t);
  g.save();g.translate(x,y);g.scale(k*dir,k);g.translate(-125,-176);
  reflect(a);
  glow(g,128,149,137,35,'#100c28',1);
  glow(g,125,154,113,26,'#080820',.97);
  glow(g,132,151,120,20,car.accent,.19);
  for(let [u,v] of [[34,154],[109,177],[205,148]])glow(g,u,v,38,7,'#080817',.98);
  const power=sat(speed*2.8+launch*4+throttle);
  if(power>.03){
   for(let j=0;j<8;j++){
    let z=95+7*j;
    const l=(45+mod(121*j,153))*power;
    glow(g,15-l*.5,z,l*.85,5,car.accent,power*.43);
    line(42-l,z+3,46,z,j%2?'#fff0acaa':car.accent,.75+power)
   }
   spray(38,147,car.accent,power,still);
   if(still)glow(g,12,120,42,11,'#ffb53c',power)
  }
  g.drawImage(a,0,0,250,186);
  for(let [u,v,d] of [[163,130,159],[220,116,144]]){
   const shine=.46+sin(3*age+id)*.08+.38*power;
   glow(g,u,v+spring,21,17,car.lamp,shine);
   glow(g,u,v+spring,32,2.3,'#fff8bb',shine);
   glow(g,u,2*d-v,11,25,car.lamp,shine*.52)
  }
  if(brake>.1||throttle>.05)spray(98,170,'#ffebba',max(brake,throttle)*.9,still);
  g.restore()
 }
 function icon(kind,x,y,colour,k=1){
  g.save();g.translate(x,y);g.scale(k,k);g.fillStyle=g.strokeStyle=colour;g.lineJoin=g.lineCap='round';g.lineWidth=1.8;
  if(kind==='story'){
   const q=new Path2D('M0 -12L3.9 -4.2L12.4 -3L6 3L7.6 11.6L0 7.4L-7.6 11.6L-6 3L-12.4 -3L-3.9 -4.2Z');
   g.fill(q);g.stroke(q)
  }else if(kind==='race'){
   g.rotate(.17);g.translate(-9,-9);
   g.stroke(new Path2D('M0 20V0Q5 -3 10 0T20 0V13Q15 16 10 13T0 13'));
   for(let j=0;j<4;j++)for(let i=0;i<3;i++)if((i+j)%2===0)g.fillRect(j*5,i*4.25+(j>1?1:-1),5.1,4.32)
  }else if(kind==='options'){
   for(let j=0;j<8;j++){g.fillRect(-1.5,-9,3,3.5);g.rotate(tau/8)}
   g.beginPath();g.arc(0,0,5,0,tau);g.lineWidth=3.8;g.stroke()
  }else if(kind==='duo'){
   for(let u of [-6,6]){
    g.beginPath();g.arc(u,-5,3.8,0,tau);g.fill();
    g.beginPath();g.arc(u,7,5.3,Math.PI,tau);g.fill()
   }
  }else if(kind==='controller'){
   g.stroke(new Path2D('M-5 -5H5Q8 -5 9 -1L11 5Q11 9 7 7L4 4H-4L-7 7Q-11 9 -11 5L-9 -1Q-8 -5 -5 -5ZM-7 0H-3M-5 -2V2M4 1H4.1M7 -1H7.1'))
  }else g.stroke(new Path2D('M-9 -3H8L4 -7M9 3H-8L-4 7'));
  g.restore()
 }
 function mode(x,y,w,h,label,kind,fn){
  const i=buttons.length,main=i<2||kind==='duo',selected=lit===i;
  buttons.push({x,y,w,h,fn});
  g.save();g.translate(x+w/2,y+h/2-(selected?1.6:0));g.transform(1,0,-.185,1,0,0);
  const cut=main?6:4,a=w/2-3,b=h/2;
  const rim=new Path2D();
  rim.moveTo(-a+cut,-b);rim.lineTo(a,-b);rim.lineTo(a,b-cut);rim.lineTo(a-cut,b);rim.lineTo(-a,b);rim.lineTo(-a,-b+cut);rim.closePath();
  const hi=kind==='duo'?'#84ffe4':i===0?'#ffe066':'#6defff',shade=kind==='duo'?'#098e82':i===0?'#ec6219':'#0869c9';
  if(selected){
   glow(g,0,0,w*.78,h*1.2,main?hi:'#93dbff',.72);
   g.strokeStyle='#131333';g.lineWidth=10;g.stroke(rim);
   g.strokeStyle='#fffde4';g.lineWidth=8;g.stroke(rim);
   g.fillStyle='#fffbce';g.beginPath();let tx=6+sin(t*5)*1.5;
   g.moveTo(-6,-b-tx-5);g.lineTo(6,-b-tx-5);g.lineTo(0,-b-tx+1);g.fill()
  }
  g.lineJoin='round';g.lineWidth=4.8;g.strokeStyle='#090d26';g.stroke(rim);
  g.save();g.translate(0,main?3:1);g.fillStyle=main?shade:'#0a1235';g.fill(rim);g.restore();
  g.save();g.clip(rim);
  wash(g,-a,-b,w,h,main?(kind==='duo'?['#e0fff8','#72ffcf','#35e3bf','#18cbae']:i?['#d4ffff','#5be4ff','#33cfff','#359af6']:['#fffab5','#ffdb58','#ffc131','#ff9233']):selected?['#eefbff','#7de8ff']:['#253b63','#0e1935']);
  if(main){
   g.fillStyle='#ffffff33';g.fill(new Path2D('M-110 -26H110L-110 6Z'));
   for(let j=0;j<3;j++)g.fillRect(a-5-j*5,-b,2,h);
   if(selected){
    const m=mod(t*132,420)-145;g.fillStyle='#ffffff36';g.transform(1,0,-.4,1,0,0);
    g.fillRect(m,-b,13,h);g.fillRect(m+17,-b,3,h)
   }
  }
  g.restore();
  g.lineWidth=selected?2:main?1.15:.85;g.strokeStyle=selected?'#fffdec':main?'#ebffff':'#6f98c9';g.stroke(rim);
  const c=main||selected?'#0d1937':'#f1f6ff';
  icon(kind,main?-a+23:-a+15,0,c,main?.91:.77);
  g.fillStyle=c;g.textAlign='center';
  if(kind==='story'){
   const slot=choice,book=books[slot];
   g.font='1000 16.8px Arial,sans-serif';g.fillText(label,7,1.8,w-66);
   g.font='900 8.6px Arial,sans-serif';g.fillText(names[drivers[slot]].toUpperCase()+'   /   '+(book.cleared>=15?'COMPLETE':('STAGE '+(book.cleared+1)+' OF 15')),7,13,w-64)
  }else{
   g.font='1000 '+(main?18:10.2)+'px Arial, sans-serif';g.fillText(label,main?7:8,main?6.2:3.6,w-(main?61:34))
  }
  g.restore()
 }
 function controls(exit){
  g.save();g.translate(0,exit*108);
  wash(g,0,243,W,117,['#090c2800','#090c2891','#070c27ee']);
  lit=padMode?max(0,padFocus):hover;
  if(split.available){
   mode(40,273,180,43,'STORY MODE','story',openStory);
   mode(230,273,180,43,'QUICK RACE','race',quick);
   mode(420,273,180,43,'2 PLAYER','duo',()=>launch(-2))
  }else{
   mode(125,273,190,43,'STORY MODE','story',openStory);
   mode(325,273,190,43,'QUICK RACE','race',quick)
  }
  let other=unlocked()>0;
  mode(other?139:200,324,116,25,'SETTINGS','options',()=>go('options'));
  mode(other?385:324,324,116,25,'CONTROLLER','controller',openPadHelp);
  if(other)mode(255,324,130,25,'FAMILY STORIES','switch',openFamily);
  g.restore();
  if(leaving)buttons=[]
 }
 // A short stereo sweep follows the kart, with a mono path on older WebViews.
 function passSound(i,level,rate,from,to){
  if(!ac||muted||!prefs.fx||!takes.has(i))return false;
  if(!ac.createStereoPanner)return playTake(i,level,rate);
  const pan=ac.createStereoPanner(),{node,gain}=audioSource(takes.get(i),pan);
  pan.connect(fxBus);pan.pan.setValueAtTime(from,ac.currentTime);
  pan.pan.linearRampToValueAtTime(to,ac.currentTime+.76);
  gain.value=level;node.playbackRate.value=rate;node.start();
  node.onended=()=>pan.disconnect();
  return true
 }
 function reveal(){
  const u=(t-revealAt)/.24;
  if(u>=1)return;
  g.save();g.translate(revealSide===1?0:640,0);g.scale(revealSide,1);g.transform(1,0,-.3,1,0,0);
  let x=860*smooth(u)-35;
  box(x-22,0,7,H,'#ffca57');box(x-10,0,12,H,'#fffee7');box(x,0,870,H,'#111935');
  for(let j=0;j<24;j++)box(x+16*(j%2),j*16,16,16,'#2e4269');
  g.restore()
 }
 function draw(){
  const age=t-entered,run=leaving?t-leaving.at:-1,both=leaving?.slot<0,trio=unlocked()===2;
  const centre=trio&&(both||leaving?.slot===2),delay=both?.55:0;
  const final=centre?delay+1.205:both?1.25:1.01;
  const exit=smooth(run/.42);
  if(run>=final){next();return}
  if(!leaving&&!(arrived&8)&&age<.54&&takes.has(82)){
   arrived|=8;playTake(82,.54,1.15)
  }
  if(run>=0&&(both||!centre)&&!(leaving.played&1)){
   const right=both||leaving.slot===1;
   if(passSound(81,.72,right?1.29:1.19,right?.57:-.57,right?-1:1))leaving.played|=1
  }
  if(run>final-.38&&!(leaving.played&2)){leaving.played|=2;playTake(83,.43,1.42)}
  if(both&&run>.23&&!(leaving.played&4)){leaving.played|=4;passSound(81,.76,1.09,-.5,1)}
  if(centre&&run>=delay&&!(leaving.played&8)){
   leaving.played|=8;passSound(81,.83,1.2,0,0)
  }
  g.save();
  const zoom=1+.047*exit+.082*(1-smooth(age/1.12));
  g.translate(320,215);g.scale(zoom,zoom);g.translate(-320,-215);
  stadium(age);
  const lap=id=>both?run-(id===0?.23:0):leaving?.slot===id?run:-1;
  
  const front=leaving?.slot===1?1:6;
  if(front===1)racer(6,age,lap(0),trio);else racer(1,age,lap(1),trio);
  if(trio)sprint(age,centre?run-delay:-1);
  racer(front,age,lap(front===1?1:0),trio);
  g.restore();
  mark(age,exit);
  controls(exit);
  if(leaving){
   const wipe=sat((run-final+.31)/.295),side=leaving.slot===1?-1:1;
   if(wipe>0){
    g.save();g.translate(side===1?0:640,0);g.scale(side,1);g.transform(1,0,-.3,1,0,0);
    const x=wipe*880-80;
    box(x+20,0,7,H,'#fff7d1');box(x+6,0,11,H,both?'#5fe2ff':gold);box(-900,0,x+904,H,'#111935');
    for(let j=0;j<24;j++)box(x-32+(j%2)*16,j*16,16,16,'#2e4269');
    g.restore()
   }
  }
 }
 return {draw,reveal,navigate,focus,key,enter,active,launch,fromFamily,remember}
})();
