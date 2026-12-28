'use strict';
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false}),img={},W=640,H=360,ink='#101c37',deep='#263e5b',aqua='#89e5fb',gold='#ffc460',white='#fff5db',red='#fa5759',tau=2*Math.PI;
const {sin,cos,abs,min,max,floor,round,hypot,atan2}=Math,mod=(x,n)=>(x%n+n)%n,clamp=(x,a,b)=>max(a,min(b,x)),rand=n=>Math.random()*n;
const paint=['#6181ff','#62d1a6','#f45448','#815fd2','#ff9c45','#d04983','#16b886','#3c94e2','#e29a42','#df618b','#bc5238','#86c949','#2ac8c4','#f492b5','#9473ef','#ed41b1'];
const hair=['#8c4a2f','#edbf73','#683525','#e7e2d7','#e9bd71','#352036','#cb8847','#25426b','#532a2d','#592f28','#683525','#ddab5b','#bc8040','#ffb8cc','#5f382f','#241e30'];
const powers=[
 ['AI OVERDRIVE','AI tunes your engine for 4s of turbo.','AI'],
 ['BIN DAY','Send a weaving wheelie bin backwards.','BIN'],
 ['FIVE RED BALLS','Launch five red balls in a wide fan.','5'],
 ['POOL SCOOP','Sweep nearby karts and steal speed.','O'],
 ['CAKE SALE','Drop three sticky cakes behind you.','CAKE'],
 ['BABY BOOM','Toss two bouncing baby dolls ahead.','BB'],
 ['GOLDEN FOOTY','Kick a spinning drop punt at the next kart.','LU'],
 ['NUGGET STORM','Spray crispy nuggets across the bend.','6'],
 ['SUN SHIELD','Block attacks and get a speed burst.','SUN'],
 ['GIFT WRAP','Wrap the next rival in ribbon.','BOX'],
 ['BIG BOUNCE','Bounce a basketball through the field.','B'],
 ['ROCKET RIDE','Blast straight through the pack.','GO'],
 ['CHICKEN RUN','Send three zigzag chickens racing.','CK'],
 ['CARTWHEEL','Flip over hazards and gain speed.','360'],
 ['NETBALL PASS','Pass a netball between two rivals.','N'],
 ['DANCE BREAK','Spin nearby rivals with a disco wave.','DJ']
];
let state='home',pick=6,t=0,clock=0,count=0,lapTimes=[],cars=[],me,boxes=[],shots=[],rings=[],finish=[],muted=false,ac,engine,volume,touch=matchMedia('(pointer:coarse)').matches,keys={},fingers={},buttons=[],auto=false,best=0;
try{best=+localStorage['lucaskart.road.v2.1']||0}catch{}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h))}
function line(x,y,u,v,c,w=1){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill()}
function panel(x,y,w,h,c=ink,b=deep){
 if(w<1||h<1)return;
 g.save();g.beginPath();g.roundRect(x+.75,y+.75,w-1.5,h-1.5,min(10,w*.16,h*.2));
 g.fillStyle=c;g.fill();g.strokeStyle=b;g.lineWidth=1.5;g.stroke();g.clip();
 wash(g,x,y,w,h,['#fff0c51a','#ffffff00','#270e172c']);g.restore()
}
// Cap height is tied to the available line box. Keep baselines on whole pixels.
function typeface(size){
 g.font=state==='race'?'900 '+round(size*1.29)+'px Arial,sans-serif':(size*1.35)+'px RaceText,Arial,sans-serif';
 g.textBaseline='alphabetic'
}
function spanWidth(s,size){
 typeface(size);
 return g.measureText(s).width*(state==='race'?.88:1)
}
function text(s,x,y,size=8,c=white,align='center',shadow=false,limit=630){
 s=String(s);
 g.save();typeface(size);g.textAlign=align;
 const ratio=state==='race'?.88:1;g.translate(x,y+size*.94);g.scale(ratio,1);
 if(shadow){g.fillStyle=ink;g.fillText(s,1,2,limit/ratio)}
 g.fillStyle=c;g.fillText(s,0,0,limit/ratio);g.restore()
}
function button(x,y,w,h,s,fn,col=gold){
 buttons.push({x,y,w,h,fn});
 if(state!=='race')return enamelButton(x,y,w,h,s,col);
 panel(x,y+2,w,h,'#172e31','#172e31');
 panel(x,y,w,h,col,'#533e32');
 let size=h>=38?14:h>=32?12:10;
 text(s,x+w/2,y+(h-size)/2-1,size,'#1a3437','center',false,w-20)
}
function badge(x,y,k){
 g.save();g.translate(x+k*30,y+4*k);g.scale(k,k);
 g.font='italic bold 12px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
 let fill=g.createLinearGradient(0,-5,0,5);
 fill.addColorStop(0,'#fffde1');fill.addColorStop(.52,'#ffe7a3');fill.addColorStop(1,'#ffb553');
 g.lineJoin='round';g.lineWidth=1.3;g.strokeStyle='#632e21';
 g.strokeText('LucasKart',0,.56,60);
 g.fillStyle=fill;g.fillText('LucasKart',0,0,60);g.restore()
}
function check(x,y,w,n){for(let j=0;j<2;j++)for(let i=0;i<w;i++)box(x+i*n,y+j*n,n,n,(i+j)%2?ink:white)}
function sound(){
 if(!window.AudioContext)return;
 if(!ac){ac=new AudioContext();initMix()}
 if(ac.state==='suspended')ac.resume()
}
function tone(f,d=.1,type='square',v=.035,end=f){if(!ac||muted)return;let o=ac.createOscillator(),a=ac.createGain(),now=ac.currentTime;o.type=type;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,now+d);a.gain.value=v;a.gain.exponentialRampToValueAtTime(.0001,now+d);o.connect(a).connect(fxBus);o.start();o.stop(now+d)}
function say(s,c=me){c.run.notice=s;c.run.noticeLeft=1.65}
function time(s){const cs=round(s*100);return floor(cs/6000)+':'+(cs%6000/100).toFixed(2).padStart(5,'0')}
function ordinal(n){return n+(['','ST','ND','RD'][n]||'TH')}
function select(i){pick=mod(i,rosterSize());menuTick()}
// Closed Catmull-Rom circuit sampled at roughly one world unit per step.
const path=[],scenery=[],pads=[],N=2048;
const ramps=[{s:530,x:30},{s:1840,x:-30},{s:3430,x:30},{s:4870,x:-30}],coins=[];
const section=s=>course?routes[course].sectors[floor(s/L*6)]:s<930?'SUNSET STRAIGHT':s<1890?'NORFOLK BEND':s<2880?'CABIN ROW':s<3920?'THE JETTY':s<5160?'DUNE RUN':'PINE SPRINGS';
const jump=c=>c.air?sin(Math.PI*c.air/.85):c.hop ? .32*sin(Math.PI*c.hop/hopTime) : 0;
let coinLimit=0;
// One pool per race, including the individual prizes at Pinball Pier.
// Track building can be skipped on a retry, so clear every claim here.
function resetCoins(){
 coinLimit=coins.length;
 for(const o of coins){o.taken=false;o.pull=0}
 for(const o of attractions)if(o.prize)coinLimit+=o.prize
}
function bankCoins(c,n=1){
 const run=c.run;
 const turbo=run.total%5+n>=5;
 run.total+=n;run.lastCoinAt=clock;
 coinGlints(c);raceCue('coin',turbo?5:run.total%5,run.total);
 if(turbo)c.boost=max(c.boost,2.1);
 const reward=turbo?'TURBO!   /   TOP SPEED '+coinBonus(c):'';
 return n>1?'JACKPOT   +'+n+' COINS'+(turbo?'   /   TURBO!':''):reward
}
function collectTrackCoins(c,dt){
 for(const o of c.run.coins){
  if(o.taken)continue;
  const distance=abs(gap(o.s,c.s));
  // Only the magnet pulls a coin off its original line. Ease it back
  // into place if the effect expires before the kart reaches it.
  const pull=c.magnet?clamp(1-distance/130,0,1):0;
  if(pull||o.pull)o.pull=!pull&&o.pull<.001?0:follow(o.pull,pull,19,dt);
  if(distance>=10||(!c.magnet&&abs(o.x-c.x)>=14))continue;
  o.taken=true;
  const message=bankCoins(c);
  if(message)say(message,c)
 }
}
// A gate seen past the start gantry already belongs to the upcoming lap.
function visibleLap(s){return clamp(round((me.s-s)/L),0,2)}

let L,ground;
const bayPoints=[[460,1620],[1010,1620],[1500,1620],[1740,1450],[1740,1100],[1510,910],[1270,1080],[1030,960],[1100,670],[1500,540],[1480,315],[1040,235],[535,312],[330,495],[460,785],[245,1100],[242,1420]];
// One in-flight bake owns the shared track arrays. A new selection cancels it.
let preparing=-1,bake=null,gridFrame=null,warmIndex=0;
function prepareCircuit(){
 if(preparing!==course){preparing=course;bake=buildCircuit();gridFrame=null}
 if(bake&&bake.next().done)bake=null
}
function track(){
 do{prepareCircuit()}while(bake)
}
function* buildCircuit(){
 for(let a of [path,scenery,pads,coins])a.length=0;
 path.push(...routes[course].line);
  L=path.length;
 path.forEach((p,i)=>{let a=path[mod(i-8,L)],b=path[(i+8)%L];p.a=atan2(b.y-a.y,b.x-a.x);p.dx=cos(p.a);p.dy=sin(p.a)});
 let a=document.createElement('canvas');a.width=a.height=N;let ctx=a.getContext('2d',{willReadFrequently:true});ctx.fillStyle=routes[course].land||'#94ad63';ctx.fillRect(0,0,N,N);
 let tile=surface(512,512),brush=tile.getContext('2d');
 for(let i=0;i<5625;i++){brush.fillStyle=course>=3?(i%2?'#ffffff17':'#08102e14'):(i%2?'#bbbd695a':'#5f8d5e59');brush.fillRect(rand(512),rand(512),rand(9),rand(4))}
 ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,N,N);yield;
 function stripe(w,c,dash=[]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.lineJoin='round';ctx.beginPath();for(let i=0;i<L;i+=4)ctx.lineTo(path[i].x,path[i].y);ctx.closePath();ctx.stroke()}
 stripe(195,'#d9ac67');stripe(187,'#ffe6a3');yield;stripe(147,ink);stripe(143,white);stripe(143,'#f35344',[20,20]);yield;stripe(122,'#485778');stripe(116,'#7788a2');stripe(111,'#716a61');stripe(3,'#ffe9a8',[19,25]);
 yield;for(let i=0;i<23000;i++){if(i%4600===4599)yield;let p=pos(rand(L),rand(110)-55);ctx.fillStyle=i%2?'#645f59':'#817967';ctx.fillRect(p.x,p.y,rand(5),1)}
 function band(a,b,w,c,dash=[]){
 ctx.setLineDash(dash);ctx.beginPath();ctx.lineWidth=w;ctx.strokeStyle=c;
 for(let j=a;j<=b;j+=3){let p=at(j);ctx.lineTo(p.x,p.y)}ctx.stroke()
 }
 yield;if(course===15)yardRoad(ctx,stamp,band);else if(course===14)turf(ctx);else if(course>=3)themeRoad(ctx,stamp,band);else if(course)decorate(ctx,stamp,band);else{
 // Boardwalk over the inlet. Visible planks, iron fasteners and rope posts.
 band(2930,3870,440,'#179ba9');band(2930,3870,327,'#2ec6bd');
 for(let i=0;i<2600;i++)stamp(2930+rand(940),rand(410)-205,()=>{ctx.fillStyle=i%3?'#74e3ce':'#fff9cf';ctx.fillRect(0,0,rand(9)+1,1.4)});
 band(2928,3870,152,'#382737');
 for(let i=2930;i<3870;i+=7)stamp(i,0,()=>{
 ctx.fillStyle=['#ab633b','#c48452','#d69960','#ba7447'][floor(rand(4))];ctx.fillRect(-4,-71,9,142);
 ctx.fillStyle='#653c39';ctx.fillRect(-4,-71,1,142);
 ctx.fillStyle='#ffca82';ctx.fillRect(-3,-70,1,140);
 for(let x of [-61,60]){ctx.fillStyle='#393545';ctx.fillRect(0,x,2,2)}
 });
 band(4110,5060,109,'#e5b470');
 for(let i=0;i<2300;i++)stamp(4115+rand(935),rand(103)-51,()=>{ctx.fillStyle=i%3?'#d59656':'#ffe6a7';ctx.fillRect(0,0,rand(6),2)});
 for(let x of [-32,-24,24,32])for(let i=4120;i<5040;i+=6)stamp(i,x,()=>{ctx.fillStyle='#c48249';ctx.fillRect(-3,0,7,2)});
 for(let s=0;s<L;s+=39){
 if(s>2920&&s<3880){
 for(let side of [-1,1])scenery.push({...pos(s,side*75),kind:'post',h:23});continue
 }
 let side=s%78?-1:1,kind=s<930||s>4090&&s<5110?'shade':s<1900||s>5300?'pine':s%156===0?'hut':'bush';
 if(kind==='shade'&&s%117!==0)kind='bush';
 let h={hut:86,bush:19+rand(14),pine:92+rand(60),shade:53}[kind];
 scenery.push({...pos(s,side*(121+rand(32))),kind,h});
 if(kind==='pine'){
 scenery.push({...pos(s,-side*(146+rand(59))),kind,h:118+rand(65)});
 }
 if(s%78===0)scenery.push({...pos(s,-side*102),kind:'bush',h:22});
 }
 }
 yield;for(let i=0;i<6;i++){
 let s=course?(i+.17)*L/6:[120,960,1860,2730,3920,4650][i];
 for(let j=0;j<5;j++)coins.push({s:s+j*27,x:sin(j*.63+i)*34,kind:'coin',taken:false,pull:0});
 }
 ramps.forEach((r,i)=>{
 r.s=round(L*([.086,.297,.554,.787][i]+.024*sin(course*3+i)));
 r.x=30*(sin(course*5+i*2.6+.4)>0?1:-1)
 });
 festivalLayout(ctx,stamp);setShows(ctx,stamp);yield;
 for(let {s,x} of ramps)stamp(s,x,()=>{
 ctx.fillStyle='#261b39';ctx.fillRect(-25,-20,50,40);
 ctx.fillStyle='#ed534a';ctx.fillRect(-23,-18,46,36);
 for(let u=-20;u<=10;u+=14){
 ctx.fillStyle='#ffe977';ctx.beginPath();ctx.moveTo(u,-16);ctx.lineTo(u+12,0);ctx.lineTo(u,16);ctx.lineTo(u+5,0);ctx.fill()}
 });
 for(let s=0;s<L&&course!==14;s+=126){
 let turn=sin(at(s+125).a-at(s).a);
 if(abs(turn)>.27)scenery.push({...pos(s+45,-Math.sign(turn)*81),kind:'turn',turn,h:35})
 }
 if(course!==14)scenery.push({...pos(0,0),kind:'arch',h:65});
 function stamp(s,x,fn){let p=pos(s,x);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);fn();ctx.restore()}
 stamp(0,0,()=>{for(let i=-1;i<=1;i++)for(let j=-8;j<8;j++){ctx.fillStyle=(i+j)%2?ink:white;ctx.fillRect(i*8,j*8,8,8)}});
 for(let i=0;i<7;i++){let s=round((i+.64)*L/7),x=i%2?30:-30;
 let fork=ramps.find(r=>abs(r.s-s)<130);
 if(fork){s=fork.s;x=-fork.x}else x=round(33*sin(course*2.4+i*2.67));
 pads.push({s,x});stamp(s,x,()=>{ctx.fillStyle='#10d2c5';ctx.fillRect(-14,-14,28,28);for(let d of [-9,0,9]){ctx.fillStyle=white;ctx.beginPath();ctx.moveTo(d,12);ctx.lineTo(d+7,0);ctx.lineTo(d,-12);ctx.lineTo(d+4,0);ctx.fill()}})}
 trackFurniture();yield;fitScenery();yield;yield* bakeLight(ctx);yield;
 ground=new Uint32Array(ctx.getImageData(0,0,N,N).data.buffer);
}
const at=s=>path[mod(floor(s),L)];
function pos(s,x){
 let p=at(s),q=at(s+1),u=s-floor(s);
 return {x:p.x-p.dy*x+u*(q.x-p.x-(q.dy-p.dy)*x),y:p.y+p.dx*x+u*(q.y-p.y+(q.dx-p.dx)*x),a:p.a}
}
function gap(a,b){return mod(a-b+L/2,L)-L/2}
let stats;
function setupDriver(c,seat){
 c.player=seat;
 // Both drivers see the same fixed coin layout. Claims, magnets and
 // missed lines are private, so driving in second never costs a speed upgrade.
 c.run={total:0,lastCoinAt:-Infinity,paid:new Set(),chain:0,
  coins:seat===1?coins:coins.map(o=>({...o})),
  hoops:seat===1?hoops:hoops.map(o=>({...o})),
  laps:seat===1?lapTimes:[],stats:seat===1?stats:{off:0,drifts:0,hoops:0},
  notice:'',noticeLeft:0,flash:0};
 resetHandling(c)
}
function start(){
 if(split.active&&!split.available)return;
 stats={off:0,drifts:0,hoops:0};
 frozenState='';track();warmIndex=0;gridFrame=null;best=record();oldBest=best;finishPlace=0;sparks=[];
 for(let o of hoops)o.taken=-1;
 resetCoins();
 sound();resetRaceAudio();state='race';count=3.4;clock=0;finish=[];lapTimes=[];shots=[];rings=[];boxes=[];fingers={};keys={};auto=!split.active&&touch&&!padMode;resetTilt();driftTap=0;
 let pool=names.slice(0,story?16:rosterSize()).map((_,i)=>i).filter(i=>i!==pick&&(!split.active||i!==split.picks[1]));
 cars=Array.from({length:8},(_,i)=>({id:split.active&&i===1?split.picks[1]:i?pool.splice(floor(rand(pool.length)),1)[0]:pick,s:-16-floor((7-i)/2)*28,x:i%2?20:-20,v:0,yaw:0,top:168+rand(16)+paceChange(),air:0,lane:rand(74)-37,throwTime:0,sun:0,turbo:0,hold:false,item:null,charges:0,magnet:0,guard:0,boost:0,spin:0,immune:0,skill:0,drift:0,wrapped:0,delay:0,pad:0,lap:0,done:false}));
 me=cars[0];setupDriver(me,1);if(split.active)setupDriver(cars[1],2);setupStory();
 if(!story)for(let c of cars.slice(split.active?2:1))c.lineSkill=[...pads,...ramps].filter(()=>rand(1)<[.16,.3,.48][prefs.pace]);
 placeItems();
}
function hit(c,owner,d=.56,id=owner.id){
 if(c.done||c.air>0)return;
 if(c.immune>0){
 if(c.player&&(c.guard||c.sun)&&!c.deflect){
 c.deflect=.6;raceCue('block');say('BLOCKED!',c)
 }
 return
 }
 // Protect the featured duel from pile-ups while keeping Lu's hits at full strength.
 let recover=story&&featured(c)&&owner!==me;
 c.v*=recover?.77:.68;
 c.spin=c.spinTime=min(.52,d*(recover?.65:.78));
 c.immune=c.spin+(c.player?3.5:recover?2.6:1.6);
 c.struck=id;burst(c,hues[id],23,id);if(c.player)c.run.flash=.23;
 if(id===9)c.wrapped=1.2;
 if(c.player)say(names[owner.id]+'  /  '+powers[id][0],c);
 if(owner.player)say('Hit '+names[c.id]+'!',owner);
 if(c.player||owner.player)impactSound(id)
}
function use(c){
 if(!c.hold||c.spin||c.done)return;let id=c.item??c.id;
 c.charges=max(0,c.charges-1);c.hold=c.charges>0;
 if(!c.hold){c.item=null;}
 c.throwTime=.36;c.delay=1.1;burst(c,hues[id],8);
 if(c.player){weaponSound(id);say(powers[id][0],c)}
 else if((id===6||id===24)&&nearDriver(c.s,140))bootImpact(.7,null,false,.32);
 function fire(speed,side=0,life=3){shots.push({id,owner:c,s:c.s+(speed<0?-14:10),x:c.x,v:speed,dx:side,launch:side,phase:side/170,trail:[],nextTrail:0,life,age:0,seen:[c]})}
 switch(id){
 case 24:fire(347,0,3.1);break;
 case 23:c.magnet=max(c.magnet,6);c.boost=max(c.boost,2.8);burst(c,hues[23],18);break;
 case 22:c.boost=max(c.boost,2.25);c.guard=c.immune=max(c.immune,3);burst(c,'#ffe489',20);break;
 case 16:c.turbo=c.boost=max(c.boost,0.1)+1.65;break;
 case 17:for(let i=-1;i<=1;i++)fire(310,i*117,3);break;
 case 18:c.guard=5;c.immune=max(c.immune,5);break;
 case 19:fire(-35,0,10);break;
 case 20:sweep(c,id);break;
 case 21:c.magnet=9;c.boost=max(c.boost,c.player?1.2:2.6);break;
 case 0:c.skill=c.boost=4;break;
 case 1:fire(-85,0,4);break;
 case 2:for(let k=-2;k<=2;k++)fire(285,33*k,2);break;
 case 3:case 15:
 sweep(c,id);
 c.boost=max(c.boost,id===3?1.7:.9);break;
 case 4:for(let k=-1;k<=1;k++)fire(-1,k*60,9);break;
 case 5:fire(245,-29);fire(245,29);break;
 case 6:case 9:case 14:fire(285,0,4);break;
 case 7:for(let k=-3;k<=3;k++)fire(270+rand(40),k*26+rand(9),1.85);break;
 case 8:c.sun=c.immune=6;c.boost=max(c.boost,1.4);break;
 case 10:fire(300,40,3.7);break;
 case 11:case 13:c.skill=id===11?2.7:1.8;c.boost=max(c.boost,c.skill);c.immune=max(c.immune,c.skill);break;
 case 12:for(let k=-1;k<=1;k++)fire(235,k*50,3.4);break;
 }
}
function down(...k){return k.some(i=>keys[i]||Object.values(fingers).includes(i))}
function update(dt){
 for(const c of cars)if(c.player){
  c.run.noticeLeft-=dt;c.run.flash=max(0,c.run.flash-dt);
  c.cheer=max(0,(c.cheer||0)-dt)
 }
 if(count>0){let old=Math.ceil(count);count=max(0,count-dt);if(Math.ceil(count)!==old)raceCue(count?'ready':'go');return}
 clock+=dt;fxStep(dt);
 driftTap=max(0,driftTap-dt);
 for(let c of cars){
 if(c.done)continue;
 const previousS=c.s;
 c.deflect=max(0,(c.deflect||0)-dt);
 for(let k of ['throwTime','sun','turbo','guard','magnet','boost','immune','spin','skill','wrapped','delay','pad'])c[k]=max(0,c[k]-dt);
 const human=!!c.player,assist=c.skill>0&&[0,11].includes(c.id);
 const steer=human?(split.active?padSteer(c):steerInput()):0;
 const brake=human&&(padBrake(c)||(!split.active&&down('ArrowDown','KeyS')));
 const gas=!human||assist||padThrottle(c)||(!split.active&&(auto||down('ArrowUp','KeyW')));
 let off=abs(c.x)>61;
 speedStep(c,dt,human,assist,brake,gas,off);
 if(!human)driveOpponent(c,dt);
 else drive(c,dt,steer,brake,off);
 if(human){markTyres(c,brake);if(off&&!c.air)c.run.stats.off+=dt}
 showStep(c,dt,previousS);challenge(c);if(human)flyThrough(c);
 c.settle=max(0,(c.settle||0)-dt);
 if(c.air>0&&c.air<=dt){c.settle=.29;if(human)raceCue('land')}
 c.air=max(0,c.air-dt);
 for(let r of ramps)if(!c.air&&abs(gap(r.s,c.s))<6&&abs(c.x-r.x)<20&&c.v>90){
 c.air=.85;c.boost=max(c.boost,1.3);
 if(human){raceCue('jump');say('JUMP BOOST!',c)}
 }
 if(human)collectTrackCoins(c,dt);
 for(let p of pads)if(!c.pad&&abs(gap(p.s,c.s))<14&&abs(c.x-p.x)<17){
 c.boost=max(c.boost,1.05);c.pad=1;if(human)raceCue('pad')
 }
 if(!c.hold&&!c.spin)for(let b of boxes){
 if(abs(gap(b.s,c.s))<10&&abs(b.x-c.x)<17&&canCollect(b,c))collectItem(b,c)
 }
 if(c.s>=(c.lap+1)*L){
 // Order finishes by fractional crossing time, even inside one physics step.
 const crossed=clock-dt*clamp((c.s-(c.lap+1)*L)/max(.00001,c.s-previousS),0,1);
 c.lap++;for(let b of boxes)b.passed.delete(c);
 if(story&&featured(c)&&c.lap<3&&(!c.hold||stage===14)){
 c.item=c.id;c.hold=true;c.charges=1;c.delay=stage===14?1.55:2.4;
 if(stage===14)say(c.id===1?'Harry: Bin day!':'Lu: Going long!')
 }
 if(human){
  c.run.chain=0;c.run.laps.push(crossed);
  if(c.lap<3){
   say(c.lap===2?'FINAL LAP':story?names[rival.id]+': '+radio[stage]:'LAP 2',c);
   if(!split.active||cars[2-c.player].lap<c.lap)raceCue(c.lap===1?'lap':'final')
  }
 }
 if(c.lap===3){
 c.done=true;c.finishTime=crossed;finish.push(c);
 if(c.player&&split.active)chime([523,659,784],.06)
 }
 }
 }
 if(me.done&&(!split.active||cars[1].done)){
 finish.sort((a,b)=>a.finishTime-b.finishTime);
 finishAt=t;playTake(106,.32);
 if(split.active){finishPlace=finish.findIndex(c=>c.player)+1;state='end';fanfare(finishPlace<=3);return}
 finishPlace=finish.indexOf(me)+1;clock=me.finishTime;
 if(course===14)playTake(24,.72);
 if(story){roundEnd();return}
 state='end';fanfare(finishPlace<=3);
 if(!best||clock<best){
 best=clock;try{localStorage['lucaskart.road.v2.'+(course+1)]=best}catch{}
 }
 return
 }
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
 let a=cars[i],b=cars[j];if(a.done||b.done||a.air||b.air||a.spin||b.spin||abs(gap(a.s,b.s))>12||abs(a.x-b.x)>13)continue;
 if(a.id===13&&a.skill||b.id===13&&b.skill)continue;

 // Compress the contact patch gradually. A brush never changes heading or speed.
 const overlap=12.8-abs(a.x-b.x),along=abs(gap(a.s,b.s));
 if(overlap<=0)continue;
 const push=min(22*dt,overlap*.5*(1-Math.exp(-10*dt)))*(1-(along/12)**2)*Math.sign(a.x-b.x||1);
 const share=a.player&&!b.player?.32:.5;
 a.x=clamp(a.x+push*2*share,-81,81);b.x=clamp(b.x-push*2*(1-share),-81,81);
 if(a.player&&overlap>2&&along<9&&clock>(b.brushUntil||0))raceCue('bump');
 b.brushUntil=clock+.65
 }
 advanceShots(dt);waveStep(dt);
 shots=shots.filter(q=>q.life>0);rings=rings.filter(r=>r.life>0);
}
// Perspective projection of a textured island, with depth-sorted roadside sprites.
const F=281,horizon=106,screen=g.createImageData(W,H-horizon),pix=new Uint32Array(screen.data.buffer);
// TV fast mode projects the road at a lower resolution. Sprites, signage
// and text stay on the full-resolution canvas and never pass through it.
const fastCanvas=surface(400,159),fastG=fastCanvas.getContext('2d');
const fastPixels=fastG.createImageData(400,159),fastData=new Uint32Array(fastPixels.data.buffer);
// Mint the spinning coin once per animation frame, shared by every track.
const coinFaces=[];
function coinFace(frame){
 if(coinFaces[frame])return coinFaces[frame];
 const a=surface(80,80),p=a.getContext('2d'),angle=frame*tau/32;
 p.translate(40,40);
 function disc(x,r,colors){
 let f=p.createLinearGradient(-19,-28,20,26);
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));
 p.fillStyle=f;p.beginPath();p.arc(x,0,r,0,tau);p.fill()
 }
 p.scale(max(.14,abs(cos(angle))),1);
 const depth=7*sin(angle)/max(.14,abs(cos(angle)));
 for(let i=0;i<5;i++)disc(depth*(i/4-.5),32,['#743911','#ffbc16','#9f4706','#ffc031']);
 p.translate(depth*.5,0);
 disc(0,32,['#ffffdc','#ffd236','#ff9e01','#fff390']);
 disc(0,26,['#a44c02','#ff9d01','#ffeda1']);
 disc(0,23,['#ffbd04','#fff593','#ffb300','#ee7a01']);
 p.font='italic 1000 37px Arial';p.textAlign='center';
 p.fillStyle='#b36105';p.fillText('7',-1,14);p.fillStyle='#fff8b0';p.fillText('7',-1,12);
 coinFaces[frame]=a;return a
}
function trackCoin(o,x,y,k){
 const phase=t*4.5+o.s*.014,h=y-(7.6+.55*sin(phase*1.6))*k;
 oval(x,y,4.2*k,1.05*k,'#15203983');
 g.drawImage(coinFace(floor(mod(phase,tau)*32/tau)),x-6*k,h-6*k,12*k,12*k);
 let shine=max(0,cos(phase))**12;
 if(shine>.1)glow(g,x-2*k,h-3*k,k*6,k*6,'#fffad9',shine)
}
// Use the same wheel projection as paintedKart, including its shortened far tyres.
function tyreShadow(yaw,lift){
 const a=round(yaw*48/tau)*tau/48,s=sin(a),c=cos(a);
 glow(g,-lightSide*2,-1.3,11.5,4.4,'#09091c',.9-lift*.34);
 oval(0,-1.45,6.5,2.15,'#0c0a1c65');
 if(lift<.12)glow(g,0,-1.25,7,2.5,'#050414',.97-lift*7);
 if(lift>.12)return;
 for(let side of [-4.025,4.025])for(let end of [-4.2,4.2]){
 let u=side*c+end*s,v=side*s-end*c;
 let y=(52.4+9-68)*.25+v*.36;
 glow(g,u,y,3.65,1.26,'#0c0a1b',1-lift*7);
 oval(u,y-.12,1.7+.42*abs(s),.45,'#100d1bc9')
 }
}
function kart(c,x,y,k){
 let id=c.id,col=paint[id],lean=c.player?c.wheel*.48:c.yaw;
 g.save();g.translate(x,y);g.scale(k,k);
 let yaw=tangent(c.s)-cameraAngle()+(c.player?chassisAngle(c):lean*1.5)-Math.atan((x-320)/F)+(c.spin?tau*c.spin/c.spinTime:0);
 tyreShadow(yaw,c.skill&&id===13?1:jump(c));
 if(c.skill&&id===13){g.translate(0,-abs(sin(c.skill*4))*11-6);g.rotate(c.skill*7);g.translate(0,6)}
 if(c.spin)g.rotate(sin(c.spin*19)*.28);
 powerAura(c);if(c.immune>0&&!c.spin&&!c.guard){g.strokeStyle=id===8?gold:aqua;g.lineWidth=.55;g.beginPath();g.arc(0,-7,11,0,tau);g.stroke()}
 if(count>0)c.gridYaw=yaw;
 g.rotate(lean*.019);
 const lift=jump(c),compression=c.settle?sin((.29-c.settle)*26)*c.settle*.27:0;
 g.translate(0,-lift*11);
 g.rotate(lift*(lean*.19+.05*sin(c.air*7)));
 g.scale(1+compression*.4,1-compression);
 litKart(id,yaw,animation(c),abs(c.x)<61&&!jump(c)&&course!==14&&k>1);kartLight(c,yaw);
 if(weather.wet&&k>1.25&&!lift&&abs(c.x)<61&&!(c.skill&&id===13))tyreSpray(c,yaw);
 g.save();g.scale(.25,.25);
 for(let side of [-1,1]){
 const angle=round(yaw*48/tau)*tau/48;
 if(c.boost&&cos(angle)>.32&&!c.spin){
 let u=side*8*cos(angle)-22*sin(angle),v=-14+.36*(side*8*sin(angle)+22*cos(angle));
 let length=13+3*sin(t*43+side)+2*cos(t*67);
 g.save();g.translate(u,v);g.rotate(.6*sin(angle));
 const plume=workshop.flames[workshop.config(id)?.[8]||0];
 glow(g,0,5,8,14,plume,.75);
 let flame=g.createLinearGradient(0,0,0,length);
 flame.addColorStop(0,'#ffffff');flame.addColorStop(.38,plume);flame.addColorStop(1,plume+'16');
 g.fillStyle=flame;g.beginPath();g.moveTo(-1.6,0);g.quadraticCurveTo(-3.5,4,0,length);
 g.quadraticCurveTo(3.5,4,1.6,0);g.fill();g.restore()
 }
 if(!lift&&(c.drift||abs(c.x)>62)){
 for(let j=0;j<7;j++){
 let age=mod(t*4+j/7,1);
 box(side*(16.1*cos(angle)+age*11)-16.8*sin(angle)-lean*age*32,.36*(side*16.1*sin(angle)+16.8*cos(angle))-6+age*11-sin(age*3.14)*6,2+age*2,2+age*2,abs(c.x)>62?'#ffedc294':c.drift>.78?gold:aqua)
 }}
 }
 g.restore();
 statusArt(c);
 g.restore();
 if(story&&featured(c)&&k<6&&k>1.3&&abs(x-320)<300){
 let w=names[id].length*6+20,yy=round(y-k*(16+11*jump(c))-19);panel(x-w/2,yy,w,16,ink,featured(c)?gold:col);g.drawImage(driverFace(id),round(x-w/2)+2,yy+1,13,13);text(names[id],x+7,yy+4,8)
 }
}
function world(){
 let p=pos(me.s,me.x),a=cameraAngle(),dx=cos(a),dy=sin(a),cx=p.x-48*dx,cy=p.y-48*dy;
 const travel=mod(a/tau*1024,1024);
 raceWeather();
 skyView(a);festivalSky(travel);if(course!==14)skyEffects(travel);
 if(!night) for(let i=0;i<4;i++){
 let x=mod(110+i*76+t*18-travel,1024)-40,y=59+sin(i*7)*9,d=sin(t*5+i)*3;
 g.beginPath();g.moveTo(x-5,y+d);g.quadraticCurveTo(x-2,y-1,x,y+2);g.quadraticCurveTo(x+2,y-1,x+5,y+d);g.strokeStyle='#39404b';g.lineWidth=.8;g.stroke()
 }
 if(course===2){
 let u=mod(t*49-travel,1024)-90,v=55+sin(t*.45)*8;
 box(u-80,v+1,61,1,'#ffffff8f');box(u-18,v,37,5,white);box(u+18,v+2,5,3,white);
 box(u-18,v-6,5,8,red);box(u+12,v+1,4,2,ink);
 for(let i=0;i<11;i++){box(u-i,v-i,6,2,white);box(u-i,v+i,6,2,'#c4eafa')}
 }
 const fast=split.active||isTV&&prefs.fastRoad;
 if(!gridFrame||gridFrame.x!==cx||gridFrame.y!==cy||gridFrame.a!==a){
 const buffer=fast?fastData:pix,width=fast?400:W,height=fast?159:H-horizon;
 // Only the central columns land in a split viewport.
 const stride=W/width,skip=split.active?76:0;
 let j=0;
 for(let row=1;row<=height;row++){
 let y=row*(H-horizon)/height;
 let z=F*29/y,u=-320*z/F,X=cx+dx*z-dy*u,Y=cy+dy*z+dx*u,sx=-dy*z/F*stride,sy=dx*z/F*stride;
 j=(row-1)*width+skip;X+=sx*skip;Y+=sy*skip;
 for(let i=skip;i<width-skip;i++,X+=sx,Y+=sy){
 if(z>830||X<0||Y<0||X>=N-1||Y>=N-1){
 buffer[j++]=night?0xff544438:coast?0xffbbb466:0xff6a946f;continue
 }
 let u=floor(X),v=floor(Y),idx=(v<<11)+u;
 if(y<48){buffer[j++]=ground[idx];continue}
 let fx=(X-u)*16|0,fy=(Y-v)*16|0;
 let a0=ground[idx],a1=ground[idx+1],a2=ground[idx+N],a3=ground[idx+N+1];
 const rb=0xff00ff,gr=0xff00;
 let wx=(16-fx)*(16-fy),wy=fx*(16-fy),wz=(16-fx)*fy,ww=fx*fy;
 buffer[j++]=0xff000000|((((a0&rb)*wx+(a1&rb)*wy+(a2&rb)*wz+(a3&rb)*ww)>>>8)&rb)|((((a0&gr)*wx+(a1&gr)*wy+(a2&gr)*wz+(a3&gr)*ww)>>>8)&gr)
 }
 }
 if(fast)fastG.putImageData(fastPixels,0,0);
 gridFrame=count>0?{x:cx,y:cy,a}:null
 }
 if(fast)g.drawImage(fastCanvas,0,horizon,W,H-horizon);else g.putImageData(screen,0,horizon);
 roadLight();skidMarks(cx,cy,dx,dy);
 if(course===14){bowl(cx,cy,dx,dy);skyEffects(travel)}
 let list=[];
 function push(p,o,h){
 let x=p.x-cx,y=p.y-cy,z=x*dx+y*dy,l=y*dx-x*dy;
 if(z<12||z>810||abs(l)>z*(split.active?.73:1.16)+h)return;
 let k=F/z;list.push({o,k,x:320+k*l,y:horizon+29*k,h})
 }
 queueShows(push);
 for(const o of me.run.coins)if(!o.taken)push(pos(o.s,o.x+(me.x-o.x)*o.pull),o,10);
 for(let o of spans)if(abs(gap(o.s,me.s))<820)push(o,o,90);
 for(const o of me.run.hoops)if(abs(gap(o.s,me.s))<560){
  const pass=visibleLap(o.s);
  if(o.taken!==pass)push(pos(o.s,hoopLane(o,pass)),o,18)
 }
 for(let o of scenery)push(o,o,o.h*1.5);
 for(let b of boxes)if(canCollect(b,me,visibleLap(b.s)))push(pos(b.s,b.x),b,10);
 for(let c of cars)if(!c.done||c===me)push(pos(c.s,c.x),c,10);
 if(story&&me.lap<3&&!(earned&gates[me.lap].bit)){
 let o=gates[me.lap];push(pos(o.s,o.x),o,12)
 }
 for(let f of sparks)push(pos(f.s,f.x),f,3);
 for(let q of shots){
 push(pos(q.s,q.x),q,10);
 if(abs(q.v)>40&&q.id!==1)q.trail.forEach((point,i)=>push(pos(point.s,point.x),{kind:'tail',id:q.id,j:i+1,h:point.h},4))
 }
 for(let {o,k,x,y,h} of list.sort((a,b)=>a.k-b.k)){
 if(o.kind==='show')showArt(o,x,y,k);
 else if(o.kind==='span')festivalSpan(o,cx,cy,dx,dy);
 else if(o.kind==='hoopGate')drawHoop(o,x,y,k);
 else if(o.kind==='star')starGate(o,x,y,k);
 else if(o.kind==='goal'){
 box(x-2*k,y-o.h*k,4*k,o.h*k,ink);box(x-1.5*k,y-o.h*k,3*k,o.h*k,white);box(x-3*k,y-22*k,6*k,22*k,red);box(x-3*k,y-20*k,6*k,3*k,white)
 }
 else if(o.kind==='spark')spark(o,x,y,k);
 else if(o.kind==='tail')comet(o,x,y,k);
 else if(o.kind==='coin')trackCoin(o,x,y,k);
 else if(o.kind==='post'){
 box(x-4*k,y-26*k,8*k,27*k,ink);box(x-3*k,y-25*k,6*k,25*k,'#a56139');box(x-3*k,y-25*k,2*k,23*k,'#d99863');box(x-4*k,y-23*k,8*k,6*k,white);box(x-4*k,y-18*k,8*k,4*k,red)
 }else if(o.kind==='arch'){
 gantry(x,y,k);
 }else if(o.kind==='turn'){
 g.save();g.translate(x,y);g.scale(Math.sign(o.turn),1);g.drawImage(img.turn,-22*k,-43*k,44*k,44*k);g.restore();
 }else if(o.kind){let im=img[o.kind],hh=o.h*k,w=im.width*hh/im.height;g.drawImage(im,round(x-w/2),round(y-hh),round(w),round(hh));propLight(o,x,y,k,w,hh)}
 else if(o.owner)projectile(o,x,y,k);
 else if(o.id!==undefined){
 if(o!==me&&k>F/48+.04){g.save();g.globalAlpha=clamp((10-k)/4,0,1);kart(o,x,y,k);g.restore()}
 else kart(o,x,y,k);
 if(split.active&&o.player&&o!==me&&k<5.8)split.marker(o,x,y,k)
 }
 else{
 glow(g,x,y,13*k,3*k,'#61eaff',.46);pickup(o,x,y,k)
 }
 }
 trackAtmosphere();airEffects();
 for(let r of rings)waveArt(r)
}
function rank(driver=me){
 return 1+cars.filter(c=>c!==driver&&(driver.done?
   c.done&&c.finishTime<driver.finishTime:c.done||c.s>driver.s||
   split.active&&c.s===driver.s&&c.player===1&&driver.player===2)).length
}
function coinGauge(){
 const {total:collected,lastCoinAt}=me.run;
 const pulse=clamp(1-(clock-lastCoinAt)/.38,0,1),full=collected===coinLimit;
 panel(158,9,66,32,'#101c38dc',full?gold:deep);
 const size=21+3*pulse;
 if(pulse)glow(g,171,22,20,18,'#ffd052',pulse*.9);
 g.drawImage(coinFace(0),171-size/2,22-size/2,size,size);
 text(collected+'/'+coinLimit,200,16,11,full?white:gold,'center',false,38);
 const run=collected%5;
 for(let i=0;i<5;i++)box(164+11*i,34,9,3,full||i<run?gold:!run&&pulse>.5?white:'#53658d')
}
function hud(){
 const {notice,noticeLeft,flash}=me.run;
 if(story)storyHUD();
 if(flash>0){g.globalAlpha=flash;box(0,0,640,360,red);g.globalAlpha=1}
 if(me.boost)for(let i=0;i<26;i++){
 let a=i*2.4,r=mod(i*37+clock*460,180)+125;
 line(320+cos(a)*r,154+sin(a)*r*.64,320+cos(a)*(r+26),154+sin(a)*(r+26)*.64,'#ffffef90',2)
 }
 panel(10,9,144,32,'#101c38dc',deep);text(ordinal(rank()),40,16,16,gold);
 text('LAP '+min(3,me.lap+1)+'/3',111,19,11,white);
 coinGauge();
 if(me.hold){panel(228,7,193,37,ink,hues[me.item]);icon(me.item,249,25,33);text(powers[me.item][0]+(me.charges>1?' x2':''),342,20,10,gold,'center',false,141)}
 button(585,9,44,34,'II',pause,white);
 if(prefs.radar)drawMap();
 lapSplit();
 if(me.magnet||me.guard||me.sun){
 let active=me.magnet?'VACUUM':me.sun?'SUN':'GUARD';
 const top=story?(secondRival?99:73):47;
 panel(10,top,98,19,ink,deep);text(active+'  '+Math.ceil(me.magnet||me.sun||me.guard)+'s',59,top+6,8,me.magnet?'#ff91fd':aqua)
 }
 if(count>0||clock<.8)gridLights();
 else if(noticeLeft>0){panel(180,48,280,25);text(notice,320,56,notice.length>32?8:10,gold,'center',false,264)}
 if(count===0&&(abs(me.x)>61||abs(me.yaw)>1.16)){
 if(abs(me.yaw)>1.5||abs(me.x)>79)button(231,169,178,35,padMode?'TRIANGLE   RESET':touch?'RESET ON TRACK':'RESET ON TRACK   R',returnToRoad,white);
 let side=abs(me.yaw)>1.16?(me.yaw>0?'<<   TURN LEFT':'TURN RIGHT   >>'):me.x>0?'<<   BACK TO ROAD':'BACK TO ROAD   >>';
 panel(235,128,170,22,ink,red);text(side,320,135,9,gold)
 }
 if(me.drift){
 panel(264,306,112,15,ink,me.drift>.78?gold:deep);
 for(let j=0;j<10;j++)box(272+10*j,310,7,7,j<me.drift*10?me.drift>.78?gold:aqua:'#344768');
 if(me.drift>.78)headline(!padMode&&touch?'CHARGED':'RELEASE',320,335,13,gold)
 }
}
function pause(){
 if(state==='pause'&&split.active&&!split.available)return;
 if(state!=='race'&&state!=='pause')return;
 last=performance.now();state=state==='race'?'pause':'race';menuTick();
 driftTap=0;fingers={};keys={};
 if(split.active){focusPage='';buttons=[];navDirection=0}
}
function pauseSummary(){
 lettering('PAUSED',320,78,26,gold);
 text(me.run.total+' / '+coinLimit+' COINS     •     '+coinBonus()+' TOP SPEED',320,99,11,white)
}
function overlay(){
 box(0,0,W,H,'#081327aa');
 if(state==='end'){quickResult();return}
 if(state==='pause'){
  if(!padMode){button(224,315,192,35,'RE-CENTRE TILT',()=>{resetTilt();pause()},white)}
 else text('CROSS / R2   Drive      L2   Brake      R1   Drift      SQUARE   Item',320,320,11,white,'center',true)
 }
 if(story){
 panel(95,55,450,251,ink,aqua);
 pauseSummary();text('Beat '+opponents()+' to clear this stage',320,121,11);
 text(powers[me.item??special(pick)][1],320,146,10,aqua);button(201,162,238,33,'RESUME',pause);radioButton();
 button(121,239,184,40,'RESTART',start);button(333,239,184,40,'TOUR',()=>go('tour'),white);return
 }
 panel(126,53,388,254,ink,aqua);
 pauseSummary();text(powers[me.item??special(pick)][0],320,122,12,aqua);text(powers[me.item??special(pick)][1],320,144,10);button(213,162,214,33,'RESUME',pause);radioButton()
 button(155,249,154,38,'RETRY',start);button(331,249,154,38,'CIRCUITS',()=>{state='courses';keys={};fingers={}},aqua)
}
function action(code){
 if(split.active){
  if(code==='Escape'||code==='KeyP')split.back();
  return
 }
 if(code==='KeyM'){muted=!muted;return}
 if(pages[state]){pageKey(code);return}
 if(state==='courses'){
 if(['ArrowLeft','KeyA'].includes(code))choose(course-1);
 if(['ArrowRight','KeyD'].includes(code))choose(course+1);
 if(code==='Enter'||code==='Space')start();
 if(code==='Escape'){state='menu'}
 return
 }
 if(state==='menu'){
 if(code==='KeyG')return go('garage');
 if(code==='Escape')go('home');
 if(code==='ArrowRight'||code==='KeyD')select(pick+1);
 if(code==='ArrowLeft'||code==='KeyA')select(pick-1);
 if(code==='ArrowUp'||code==='KeyW')driverGridStep(-1);
 if(code==='ArrowDown'||code==='KeyS')driverGridStep(1);
 if(code==='Enter'||code==='Space')state='courses';return
 }
 if(code==='KeyP'||code==='Escape')pause();
 if(state==='pause'&&code==='KeyN')return nextSong();
 if(state==='pause'&&code==='Enter'){pause();return}
 if(state==='race'&&code==='Space'&&count===0)use(me);
 if(state==='race'&&code==='KeyR')returnToRoad();
 if(state==='race'&&code==='KeyE'){auto=!auto;say(auto?'AUTO THROTTLE ON':'AUTO THROTTLE OFF')}
 if(state==='end'&&code==='Enter')start();
 if(state==='end'&&code==='Escape')go('courses');
}
window.onkeydown=e=>{if(transfer.open)return;if(!isTV&&!split.active){padMode=false;focusPage=''}if(e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();if(!e.repeat){sound();action(e.code)}keys[e.code]=1};
window.onkeyup=e=>delete keys[e.code];
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(state==='race')pause();if(ac?.state==='running')ac.suspend().catch(()=>{})}
 else{last=performance.now();if(ac?.state==='suspended')ac.resume().catch(()=>{})}
});
window.onblur=()=>{keys={};fingers={};if(state==='race')pause()};
function pointer(e,first){
 if(split.active)return;
 if(transfer.open||e.target!==canvas&&first)return;
 let b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*640/b.width,y=(e.clientY-b.top)*360/b.height;
 if(first){padMode=false;focusPage="";sound();canvas.setPointerCapture(e.pointerId);if(e.pointerType==='touch'){touch=true;auto=true}
 if(state==='match'&&match.phase==='aim'&&x>=174&&x<=466&&y>46&&y<218){
  match.aim=clamp(x-320-match.play.wind,-140,140);match.manual=true;matchAction();return
 }
 for(let z of buttons)if(x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h){z.fn();buttons=[];return}
 }
 if(state!=='race')return;
 gesture(e,x,first)
}
window.onpointerdown=e=>pointer(e,true);
window.onpointermove=e=>{if(e.pointerId in fingers)pointer(e,false)};
window.onpointerup=e=>{
 if(transfer.open)return;
 sound();enableTilt();lift(e)
};
window.onpointercancel=e=>{delete fingers[e.pointerId]};
canvas.oncontextmenu=e=>e.preventDefault();
// Freeze the scene once behind menus instead of projecting 160,000 road pixels
// every frame while the player is paused or reading their lap times.
let last=0,frozenState='';
const frozenWorld=surface(W,H);
function renderRace(){
 if(split.active){
  if(state==='race')split.draw();
  else{renderScale(menuScale());split.overlay()}
  return
 }
 if(state==='race'){frozenState='';world();hud();return}
 if(frozenState!==state){
 renderScale(1);world();frozenWorld.getContext('2d').drawImage(canvas,0,0);frozenState=state;renderScale(menuScale())
 }
 g.drawImage(frozenWorld,0,0);
 overlay()
}
// Keep putImageData at the native road resolution. Menus are rendered at
// up to 1080p without changing keyboard, pointer or controller coordinates.
function menuScale(){return isTV||innerWidth*devicePixelRatio>=1250?3:2}
function renderScale(scale){
 if(canvas.width===W*scale)return;
 canvas.width=W*scale;canvas.height=H*scale;
 g.setTransform(scale,0,0,scale,0,0);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality=scale>1?'high':'low'
}
function frame(now){
 pollPad(now);
 if(transfer.open){last=now;requestAnimationFrame(frame);return}
 // A controller can resume during pollPad, after the browser stamped this frame.
 let dt=clamp((now-last)/1000,0,.08);last=now;if(state!=='pause')t+=dt;buttons=[];
 renderScale(state==='race'?(split.active?2:1):menuScale());
 if(split.active&&!split.available)split.missing();
 else if(pages[state])pages[state]();else if(state==='menu')menu();else if(state==='courses')courseMenu();
 else{
 if(state==='race'){while(dt>0&&state==='race'){let d=min(dt,1/90);update(d);dt-=d}}
 if(state==='result'){renderScale(menuScale());result()}else renderRace()
 }
 padHighlight();titleScene.reveal();soundtrack();
 if(!bankReady&&window.AudioBuffer)prepareAudio();
 else if(['home','menu','courses','tour','brief'].includes(state))prepareCircuit();
 if(state==='race'&&count>0){
 warmGrid();
 if(course===14&&redFrames.size<32){
 for(let f=0;f<32;f++)if(!redFrames.has(f)){redFrame(f);break}
 }
 if(warmIndex>=120&&gearFrames.size<32){
 for(let f=0;f<32;f++)if(!gearFrames.has(f)){gearFrames.set(f,dropPunt(f));break}
 }
 }
 requestAnimationFrame(frame)
}
async function loadGame(){
 renderScale(menuScale());
 if(document.fonts)await Promise.all(['RaceText','RaceDisplay'].map(f=>document.fonts.load('16px '+f).catch(()=>{})));
 let ready=0,total=Object.keys(art).length+5;
 function progress(label){
 box(0,0,W,H,navy);
 glow(g,320,145,295,139,'#2879ce',.36);
 if(!marquee)marquee=buildMarquee();
 g.drawImage(marquee,90,56,460,133);
 box(159,207,322,6,midBlue);box(159,207,round(322*ready/total),6,gold);
 text(label,320,232,11,white)
 }
 progress('LOADING THE GRID');
 await Promise.all(Object.entries(art).map(async([key,url])=>{
 const i=img[key]=new Image();i.src=url;await i.decode();
 ready++;progress('LOADING THE GRID')
 }));
 g.imageSmoothingEnabled=true;
 for(let step of [prepareCast,familyArt,sceneArt,crowdArt,backyardArt]){
 await new Promise(requestAnimationFrame);
 step();ready++;progress('GETTING READY')
 }
 if(isTV)sound();
 titleScene.enter();window.kartReady=true;requestAnimationFrame(frame)
}
queueMicrotask(()=>loadGame().catch(error=>{
 console.error(error);box(0,0,W,H,navy);
 text('The artwork could not load. Reopen the full HTML file in your browser.',320,166,12,white)
}))
