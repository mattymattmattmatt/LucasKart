// Track-side set pieces and their playable lines. Distances are measured along
// the centreline so every kart meets a moving target at the same instant.
const trackActs=[
 ['Breakwater','Catch the white crest to jump the surf.','#56ffe8','#087c99'],
 ['Cloud Nine','Drive under a balloon basket for a windy lift.','#ffdf70','#ac4a46'],
 ['Runway Rush','Follow the runway lights into the jet wash.','#9afcff','#324364'],
 ['Fish Frenzy','Scoop up the fish the penguins toss for a shield.','#ffe596','#17738c'],
 ['Jam Session','Scoop three tumbling berries to fire up the turbo.','#ffb8b8','#922941'],
 ['Kite Surfers','Follow the moving kite shadows to ride the wind.','#fff7bb','#cc7842'],
 ['Crane Game','Drive beneath the swinging freight for a bubble guard.','#ffbc48','#233957'],
 ['Tramline Express','Stay on the glowing rails to charge your boost.','#70fff8','#34718a'],
 ['Petal Power','Bloom a giant lily to draw in coins.','#fce1fc','#246d63'],
 ['Afterburn Alley','Drift through the light tunnel to charge twice as fast.','#59edff','#251856'],
 ['Midnight Delivery','Catch the golden parcel tumbling down Fruit Row.','#ffdb67','#842a34'],
 ['Pinball Pier','Hit each gold bumper once for three coins.','#ff86df','#492381'],
 ['Paddle Steamer','Ride the paddle wheel spray for a flying start.','#98ffed','#205480'],
 ['Mark of the Year','Get under the falling footy to earn a kick.','#ffe353','#296c52'],
 ['Red Footy','Pick up a red footy and bounce it straight ahead.','#ffed95','#ac162b']
];
let showZones=[],attractions=[];
function setShows(ctx,stamp){
 attractions=[];
 const [, ,light,base]=trackActs[course];
 const add=(s,side,type,j)=>attractions.push({s,side,type,j,kind:'show',
  prize:course===11&&type==='target'?3:0});
 // Pick clear stretches on opposite halves. Prefer straights for jumps.
 const length=course===14?165:225;
 showZones=[.19,.68].map((f,index)=>{
  let score=-Infinity,mid=0;
  for(let d=-.112;d<.115;d+=.008){
   const s=round(L*(f+d));
   let v=-abs(d)*3;
   for(let k=-240;k<245;k+=60)v-=abs(wrapAngle(tangent(s+k+40)-tangent(s+k-40)));
   for(let o of hoops)if(abs(gap(o.s,s))<310)v-=1.2;
   if(abs(gap(s,spans[0].s))<460)v-=1.9;
   if(v>score){score=v;mid=s}
  }
  if(course===14)mid=round(L*(index?.75:.25));
  const zone={s:mid,j:index,r:length};
  if(course!==14)for(let n=-length;n<=length;n+=5)stamp(mid+n,0,()=>{
   const u=n+length,wet=[0,3,8,12].includes(course),neon=[9,11].includes(course);
   ctx.fillStyle=base+(wet?'f2':'cd');ctx.fillRect(-3,-59,7,118);
   ctx.fillStyle='#ffffff0e';ctx.fillRect(-3,-49,6,98);
   for(let side of [-1,1]){
    const x=side*54;
    ctx.fillStyle=u%30<15?light:base;ctx.fillRect(-3,x-2,7,4);
    if(course===2){
     ctx.fillStyle=white;
     if(u%58<32)ctx.fillRect(-3,-1.6,7,3.2);
     if(u<38||u>410)for(let p=10;p<52;p+=7)ctx.fillRect(-3,p*side,7,3);
    }else if(course===7){
     for(let p of [-1,1]){
      ctx.fillStyle=ink;ctx.fillRect(-3,side*30+p*9-2,7,4);
      ctx.fillStyle='#d7daf2';ctx.fillRect(-3,side*30+p*9,7,1.5)
     }
    }else if(wet){
     for(let j=0;j<10;j++){
      ctx.fillStyle=j%3?light+'5c':'#ffffff92';ctx.fillRect(rand(6)-3,side*rand(54),1,1+rand(9))
     }
    }else if(neon){
     ctx.fillStyle=light+'75';ctx.fillRect(-3,x*.4,7,1.5);
     if(u%30===0)ctx.fillRect(-2,side===1?0:-54,1.5,54)
    }else if(course===13){
     if(u%30===0){ctx.fillStyle='#ffffff77';ctx.fillRect(0,-52,2,104)}
    }else if(u%20===0){
     ctx.fillStyle='#160f333f';ctx.fillRect(-2,-56,2,112)
    }
   }
  });
  // Different structures read in silhouette, even in the distance.
  if([2,6,7,9,10,11].includes(course))for(let j=0;j<=10;j++)add(mid+(j-5)*45,0,'frame',j);
  if([0,3,4,5,8,12,13,14].includes(course))for(let j=0;j<10;j++){
   add(mid+(j-4.5)*47,j%2?1:-1,'side',j)
  }
  if(course===2)add(mid+75,0,'jet',index);
  if(course===7)add(mid+160,index?1:-1,'tram',index);
  if(course===12||course===11)add(mid,index?1:-1,'wheel',index);
  const num=[2,2,1,3,5,3,2,0,3,0,3,3,2,2,1,3][course];
  for(let j=0;j<num;j++)add(mid+(j-(num-1)/2)*(num===5?86:num===3?145:220),0,'target',j+index*6);
  return zone
 })
}
function showLane(o,l){
 const phase=clock*(.85+l*.15)+o.j*1.8+l*2;
 switch(course){
 case 0:case 12:return sin(phase)*18;
 case 2:return 0;
 case 3:case 4:case 10:return 40*sin(phase*1.45);
 case 14:return [-24,24,0][l%3]*(o.j?-1:1);
 case 13:return 32*sin(l*2+o.j);
 default:return sin(phase)*34
 }
}
function laneWidth(){return [32,23,26,17,16,22,21,0,19,0,18,17,30,20,20,20][course]}
function showStep(c,dt,prev){
 if(c.s<0||c.spin||c.lap>2)return;
 const human=!!c.player;
 if(course===7||course===9){
  const zone=showZones.find(z=>abs(gap(c.s,z.s))<z.r);
  if(!zone){c.rail=0;return}
  if(course===9){
   if(c.slide&&c.drift<1){
    const before=c.drift;
    c.drift=min(1,c.drift+dt*1.38);
    if(human&&before<=.78&&c.drift>.78)raceCue('charged')
   }
   return
  }
  const side=(c.lap+zone.j)%2?-1:1;
  c.rail=abs(c.x-side*30)<14?(c.rail||0)+dt:0;
  if(c.rail>.38){c.boost=max(c.boost,.88);if(human&&c.rail-dt<=.38){say('EXPRESS LINE!',c);raceCue('pad');burst(c,aqua,15)}}
  return
 }
 for(const o of attractions){
  if(o.type!=='target')continue;
  const s=o.s+c.lap*L;
  if(prev>=s||c.s<s||abs(c.x-showLane(o,c.lap))>laneWidth())continue;
  let msg=trackActs[course][0].toUpperCase()+'!',snd='pad';
  switch(course){
   case 15:c.magnet=max(c.magnet,3);c.boost=max(c.boost,1.3);msg='FETCH!   /   MAGNET BOOST';break;
   case 3:case 6:c.guard=c.immune=max(c.immune,4);snd='block';msg='BUBBLE GUARD';break;
   case 4:
    if(c.fruitLap!==c.lap){c.fruitLap=c.lap;c.fruit=0}
    c.fruit++;
    if(c.fruit<3){msg='BERRIES   '+c.fruit+'/3';snd='coin'}
    else{c.fruit=0;c.boost=max(c.boost,2.3);msg='JAM TURBO!'}break;
   case 8:
    if(human&&!c.run.coins.some(o=>!o.taken)){c.boost=max(c.boost,1.3);msg='PETAL BOOST!'}
    else{c.magnet=7;snd='item';msg='PETAL MAGNET'}
    break;
   case 10:case 13:
    if(!c.hold&&human){c.item=course===13?6:16;c.hold=true;c.charges=course===13?1:2;msg=course===13?'MARK!   /   GOLDEN FOOTY':'SPECIAL DELIVERY!';snd='item'}
    else c.boost=max(c.boost,.88);break;
   case 11:
    c.boost=max(c.boost,1.1);msg='BUMPER BOOST!';
    if(human&&!c.run.paid.has(o)){
     c.run.paid.add(o);msg=bankCoins(c,o.prize);snd=null
    }
    break;
   case 14:
    if(!human)continue;
    if(!c.hold){
     c.item=24;c.hold=true;c.charges=1;snd='item';c.cheer=1.2
    }else{
     c.boost=max(c.boost,.88);msg='ITEM HELD   /   TURBO!'
    }
    break;
   case 2:case 5:c.boost=max(c.boost,1.55);break;
   default:if(!c.air&&c.v>70)c.air=.85;c.boost=max(c.boost,1.15);snd='jump'
  }
  if(human){
   say(msg,c);burst(c,trackActs[course][2],14);
   if([0,12].includes(course))playTake(128,.45,.91+rand(.18));
   else if(course===2)playTake(88,.22,.7);
   else if(snd)raceCue(snd)
  }
 }
}
function queueShows(push){
 for(let o of attractions){
  const d=gap(o.s,me.s);
  if(d>775||d< -46)continue;
  if(o.type==='target'&&d<0&&![1,6].includes(course))continue;
  const lane=o.type==='target'?showLane(o,visibleLap(o.s)):o.side*(o.type==='wheel'?106:77);
  push(pos(o.s,lane),o,110)
 }
}
function showArt(o,x,y,k){
 const [, ,light,base]=trackActs[course],phase=clock*2.6+o.j,l=visibleLap(o.s);
 g.save();g.translate(x,y);g.scale(k,k);
 function stroke(x,y,u,v,c,w=1){line(x,y,u,v,c,w)}
 function sprite(name,h,w,bottom=0){g.drawImage(img[name],-w/2,bottom-h,w,h)}
 function circle(x,y,r,c,w){
  g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=w;g.stroke()
 }
 function lamp(x,y,r,c){glow(g,x,y,r*3,r*3,c,.8);oval(x,y,r,r,c);oval(x,y,.45*r,.45*r,white)}
 if(o.type==='frame'){
  if(course===2||course===7){
   for(let side of [-1,1]){
    const active=course===2||side===((l+(abs(gap(o.s,showZones[0].s))<260?0:1))%2?-1:1);
    if(active){
     const offset=course===7?30:50;
     glow(g,side*offset,0,19,3,light);
     if(course===7)for(let j=0;j<2;j++)for(let h of [-1,1])stroke(side*30,-1-j*2,side*30+8*h,j*-2+1,light,1);
     else lamp(side*offset,-1,1.3,o.j===floor(clock*10)%11?gold:light)
    }
   }
  }else{
   const neon=course===9||course===11,awning=course===10;
   for(const side of [-1,1]){
    let X=side*71;
    stroke(X,0,X,-50,ink,6);stroke(X,0,X,-50,base,4);
    stroke(X,-38,X*.77,-55,ink,6);stroke(X,-38,X*.77,-55,light,2);
    if(neon){
     stroke(X,0,X,-43,light,1.6);
     glow(g,X,-21,14,39,light,.52);
    }
    if(course===6)for(let h=0;h<37;h+=6)stroke(X-2,-h,X+2,-h-3,light,2)
   }
   stroke(-73,-55,73,-55,ink,7);
   stroke(-73,-55,73,-55,base,5);
   if(neon){
    const pulse=mod(o.j+floor(clock*8),5)===0;
    stroke(-72,-53,72,-53,pulse?white:o.j%2?light:'#ff509c',pulse?3:1.4);
    if(course===11)for(let n=-6;n<=6;n++)lamp(n*10,-51,1.25,n%2?gold:light)
   }
   if(awning)for(let j=-7;j<=7;j++){
    const col=j%2?red:'#fff3ce';
    g.fillStyle=col;g.fillRect(j*10-5,-61,10,12);oval(j*10,-49,5,4,col);
    if(j%3===0){stroke(j*10,-46,j*10,-41,ink);lamp(j*10,-40,1.65,gold)}
   }
  }
 }else if(o.type==='jet'){
  const distance=gap(o.s,me.s);
  g.translate(clamp(distance*.30-30,-130,140),-51-max(0,distance-70)*.08);
  g.rotate(-.15);
  for(let side of [-1,1]){
   stroke(0,0,side*70,-7,'#385079',7);stroke(0,-2,side*70,-8,white,4);
   oval(side*28,4,6,7,white);oval(side*28,5,5,5,ink);oval(side*28,5,2,2,'#8eaec6');
   lamp(side*70,-7,1.3,side>0?red:aqua)
  }
  stroke(0,-7,0,-26,red,6);stroke(-22,-14,22,-14,red,3);
  oval(0,0,12,13,'#98afc4');oval(0,-3,12,11,white);oval(0,-6,9,3,navy);
  lamp(0,8,1.7,'#ffffbb')
 }else if(o.type==='tram'){
  g.translate(0,-5+sin(phase)*.5);
  stroke(-8,-49,0,-64,ink,1.4);stroke(0,-64,9,-49,ink,1.4);
  panel(-18,-50,36,51,'#197566','#142b39');panel(-16,-44,32,25,'#ffe3ae',ink);
  for(let j=-1;j<=1;j++)panel(j*10-4,-40,8,19,'#395469',ink);
  stroke(-17,-14,17,-14,gold,2);
  lamp(0,-10,3,'#fff3ce');stroke(-16,-2,16,-2,ink,4)
 }else if(o.type==='wheel'){
  const fair=course===11,r=fair?56:38;
  for(let s of [-1,1])stroke(0,-r-8,25*s,0,ink,5);
  g.translate(0,-r-8);circle(0,0,r,ink,5);circle(0,0,r,light,2);
  for(let j=0;j<14;j++){
   let a=tau*j/14+clock*(fair?.28:1.7),vx=r*cos(a),vy=r*sin(a);
   stroke(0,0,vx,vy,fair?light:'#a94a32',1.6);
   if(fair){lamp(vx,vy,2.5,[gold,light,aqua][j%3]);panel(vx-6,vy+2,12,8,j%2?red:aqua,ink)}
   else{g.save();g.translate(vx,vy);g.rotate(a);panel(-4,-7,8,14,'#c66133',ink);g.restore()}
  }
  oval(0,0,8,8,base);lamp(0,0,4,gold)
 }else if(o.type==='side'){
  if(course===3){g.rotate(.12*sin(phase));sprite('penguin',29,23,-abs(sin(phase))*4)}
  if(course===4)sprite('berry',35,30);
  if(course===8)sprite('flower',34+sin(phase)*4,31);
  if(course===5){stroke(0,0,18*sin(phase),-58,white,.5);g.translate(18*sin(phase),-48);sprite('kite',36,23)}
  if(course===0||course===12){
   for(let j=0;j<20;j++){
    let u=mod(clock*1.2+j*.31,1);
    oval(-o.side*u*(12+j),-sin(u*Math.PI)*(12+j),1.7-u,2, j%2?'#c6ffff':'#5bdef2')
   }
  }
  if(course>=13){
   stroke(0,0,0,-37,white,1.3);
   g.fillStyle=o.j%3?base:gold;g.beginPath();g.moveTo(0,-37);g.lineTo(-o.side*17,-31+2*sin(phase));g.lineTo(0,-24);g.fill();
   if(course===14)for(let j=0;j<16;j++){
    const u=mod(clock*.76+j*.37,1);
    oval(-o.side*u*(j+12),-u*(44+j*3),1-u*.8,1.6,[red,gold,white][j%3])
   }
  }
 }else{
  const w=laneWidth();
  glow(g,0,0,w*1.6,6,light,.88);
  oval(0,0,w,2.5,light+'82');oval(0,0,w*.82,1.45,base);
  for(let side of [-1,1])lamp(side*w,-1,1.15,light);
  if(course===0||course===12){
   for(let j=-15;j<=15;j++){
    let h=4+2*sin(phase+j*.53);
    oval(j*2,0,4,h,'#199bc8');oval(j*2,-h,3,1.6,'#b7f9ff');
    if(j%3===0)oval(j*2,-h-2-abs(3*sin(phase+j)),.72,1,white)
   }
  }else if(course===1){
   g.translate(0,-46+4*sin(phase));
   for(let side of [-1,1])stroke(side*7,0,side*19,-27,ink,1);
   panel(-10,-5,20,10,'#964227',ink);
   glow(g,0,-12,16,25,'#ffbd40',.8);oval(0,-11,3,6,'#fff7a2');
   for(let j=0;j<4;j++)oval(0,-49,32-j*8,37,[ink,red,gold,'#fff1c4'][j])
   for(let j=0;j<7;j++)stroke(j*5-15,-8-mod(phase*8+j*11,31),j*5-15,-3-mod(phase*8+j*11,31),light+'ae',1)
  }else if(course===2||course===5){
   for(let j=-3;j<=3;j++){
    const h=mod(phase*8+j*9,27);
    stroke(j*5,-h,j*5+sin(phase)*5,-h-6,white,.8)
   }
   if(course===5){g.translate(0,-32);g.rotate(sin(phase)*.35);sprite('kite',33,23)}
  }else if(course===6){
   g.translate(0,-43+sin(phase)*4);
   for(let side of [-1,1])stroke(side*14,-22,-showLane(o,l),-58,ink,1.4);
   panel(-21,-24,42,25,'#da5528',ink);
   for(let j=-17;j<20;j+=5)stroke(j,-21,j,-3,'#8e3828',2);
   stroke(-19,-23,19,-23,gold,1.4);lamp(0,0,2.2,light)
  }else if(course===15){
   g.translate(0,-2-abs(sin(phase*1.6))*20);sprite('tennis',19,19)
  }else if(course===14){
   const lift=abs(sin(phase*1.35));
   g.translate(0,-11-7*lift);g.rotate(.16*sin(phase));
   glow(g,0,0,21,21,'#ff673d',.64);
   icon(24,0,0,23)
  }else{
   const rise=course===13?clamp(gap(o.s,me.s)*.2,0,44):abs(sin(phase*1.4))*7;
   g.translate(0,-10-rise);glow(g,0,0,18,18,light,.8);
   g.rotate(.25*sin(phase));
   if(course===3){
    for(let sign of [-1,1])stroke(-7,0,-13,sign*4,'#f88136',3);
    oval(0,0,10,6,navy);oval(0,-.4,9.3,5.1,'#ed792d');
    oval(0,-1.1,9,4.1,gold);oval(0,-2.7,6,1.5,'#fff7c1');
    oval(5,-1,2.2,2.2,white);oval(5.5,-1,1.4,1.4,ink);
    stroke(-3,-4,-4,3,white,1.9)
   }
   if(course===4){
    const jam=g.createRadialGradient(-3,-6,1,0,-2,11);
    jam.addColorStop(0,'#ffbc91');jam.addColorStop(.4,'#ff5149');jam.addColorStop(1,'#930c3d');
    oval(0,0,9,10,'#64162f');oval(0,-1,8.5,9.5,jam);
    for(let j=0;j<7;j++)oval(j%3*4-5,floor(j/3)*4-4,.6,1,'#ffe996');
    for(let j=-1;j<=1;j++)oval(j*4,-9-abs(j),4,2,'#78cc5a')
   }
   if(course===8){
    g.rotate(phase*.45);
    for(let j=0;j<8;j++){g.rotate(tau/8);oval(0,-7,4,7,'#de659f');oval(0,-8,3.6,5,light);oval(0,-10,1,2,white)}
    oval(0,0,6,6,'#ce590e');oval(0,-1,5,5,gold);oval(-1,-3,2,1,'#ffffbb')
   }
   if(course===10){
    panel(-11,-10,22,20,'#ae2438',ink);panel(-11,-10,22,16,'#f54c3a',ink);
    stroke(0,-10,0,10,gold,4);stroke(-11,-3,11,-3,gold,3);
    for(let sign of [-1,1])circle(4*sign,-11,3.6,gold,1.7);
    stroke(-8,-8,-4,-8,'#ffb792',1.5)
   }
   if(course===11){
    oval(0,0,12,12,ink);circle(0,0,11,me.run.paid.has(o)?aqua:gold,2);circle(0,0,8,light,1);
    if(me.run.paid.has(o)){
     for(const h of [-4,1]){stroke(-5,h+3,0,h,aqua,2);stroke(0,h,5,h+3,aqua,2)}
    }else{
     g.drawImage(coinFace(floor(mod(phase,tau)*32/tau)),-8,-8,16,16)
    }
   }
   if(course===13)icon(6,0,0,24,clock)
  }
 }
 g.restore()
}

// All weather cues share one continuous timeline. me.s is total driven
// distance, so crossing the line, stopping or pausing can't reset a fade.
const weather={rain:0,cloud:0,wet:0,bow:0,gust:0,finale:0,day:0};
function fadeRange(x,lo,hi){
 const u=clamp((x-lo)/(hi-lo),0,1);
 return u*u*(3-2*u)
}
function raceWeather(){
 const distance=split.active?max(cars[0].s,cars[1].s):me.s;
 const p=clamp(distance/(3*L),0,1),w=weather;
 const showers=[0,2,3,7,12].includes(course);
 // The sky closes in before the shower. Wet tarmac takes longer to dry.
 w.cloud=showers?fadeRange(p,.12,.39)*(1-fadeRange(p,.55,.84)):0;
 w.rain=showers?fadeRange(p,.22,.45)*(1-fadeRange(p,.55,.77)):0;
 w.wet=showers?fadeRange(p,.25,.50)*(1-fadeRange(p,.67,.99)):0;
 w.bow=showers?fadeRange(p,.635,.805)*(1-.6*fadeRange(p,.92,1)):0;
 w.gust=[1,4,5,8].includes(course)?fadeRange(p,.16,.48)*(1-.52*fadeRange(p,.71,.99)):0;
 w.finale=fadeRange(p,.56,.82);
 w.day=fadeRange(p,.04,.98);
 const dusk=[6,10,13].includes(course);
 setting=night?0:(dusk?.7+.3*w.day:w.day)*(1-.82*w.cloud)
}

// A small seamless strip of moving cloud shadows. Bake the soft edges
// once, then pan the two pieces behind the road at the panorama's speed.
let showerClouds;
function cloudBank(travel){
 if(!showerClouds){
  showerClouds=surface(1024,108);const p=showerClouds.getContext('2d');
  wash(p,0,0,1024,108,['#162a50ae','#637fa076','#bdd9e226']);
  for(let j=0;j<32;j++){
   const x=mod(211*j,1024),y=16+17*sin(j*2.6),r=88+14*(j%5);
   for(const offset of [-1024,0,1024]){
    if(x+offset<-r||x+offset>1024+r)continue;
    glow(p,x+offset,y+22,r,29,'#d9efff',.19);
    glow(p,x+offset,y,r,42,'#162d51',.42)
   }
  }
 }
 const shift=mod(travel*2-clock*3.5,1024);
 g.save();g.globalAlpha=weather.cloud;
 g.drawImage(showerClouds,-shift,0);
 if(shift>1024-W)g.drawImage(showerClouds,1024-shift,0);
 g.restore()
}
function skyEffects(travel){
 const w=weather;
 if(night){
  if(course!==14){
   g.save();g.globalAlpha=w.day;
   wash(g,0,0,W,horizon,['#0a0d4860','#25468b00','#ff549225']);g.restore()
  }
  if(!w.finale)return;
  g.save();
  for(let i=0;i<3;i++){
   // Stagger the three launchers so the finale builds one burst at a time.
   const cycle=clock*.53+i*.36,life=mod(cycle,1),seq=floor(cycle);
   const level=fadeRange(w.finale,i*.22,i*.22+.55);
   if(!level)continue;
   const x=mod(51+seq*217+i*337-travel,1024)-48,y=40+17*sin(seq*3+i),col=[gold,aqua,'#ff8cbc'][i];
   if(x>688)continue;
   g.globalAlpha=level;
   if(life<.25)line(x,105-(105-y)*life*4,x,111-(105-y)*life*4,col,1.6);
   else{
    const q=(life-.25)/.75,radius=32*(1-(1-q)**3);
    glow(g,x,y,39,38,col,(1-q)**3);
    g.globalAlpha=level*(1-q*q);
    for(let n=0;n<24;n++){
     const a=n*tau/24+i,r=n%2?radius:radius*.72;
     line(x+cos(a)*r,y+sin(a)*r+q*q*14,x+cos(a)*r*.86,y+sin(a)*r*.86+q*q*11,n%3?col:white,1.3)
    }
   }
  }
  g.restore()
 }else{
  if(w.cloud)cloudBank(travel);
  if(!w.bow)return;
  const x=mod(530-travel,1024)-170;
  g.save();g.globalAlpha=.34*w.bow;
  ['#ff6c73','#ffb46a','#fff599','#8dfcae','#84caff','#c482ff'].forEach((color,j)=>{
   g.beginPath();g.arc(x,143,129-j*3,Math.PI,tau);g.strokeStyle=color;g.lineWidth=3.2;g.stroke()
  });g.restore()
 }
}
function airEffects(){
 const w=weather;
 if(w.cloud){
  g.save();g.globalAlpha=w.cloud;
  wash(g,0,0,W,H,['#14265319','#709fcc21','#41537a42']);g.restore()
 }
 if(w.rain){
  g.save();
  for(let i=0;i<54;i++){
   // Stagger the first and last drops as the shower passes.
   const onset=.68*mod(i*.617,1),weight=fadeRange(w.rain,onset,onset+.32);
   if(!weight)continue;
   const u=mod(clock*(1.3+i%3*.22)+i*.387,1);
   const x=mod(i*93+clock*31,680)-32,y=380*u-14;
   g.globalAlpha=weight;
   line(x,y,x+(x-320)*.025-me.yaw*6,y+6+i%7,'#dfefff80',.84)
  }
  g.restore()
 }
 if(w.gust){
  const petals=course===8||course===4;
  g.save();
  for(let j=0;j<24;j++){
   const x=mod(143*j-clock*(petals?61:140)-sin(clock+j)*22,670)-26;
   const u=mod(17*j+clock*(petals?37:8),220)/220;
   const y=u*220+sin(j*7+clock*3)*9;
   g.globalAlpha=w.gust*min(1,6*u,6*(1-u));
   if(petals)oval(x,y,1.6,.5+abs(sin(clock*5+j)),j%2?'#ffbdddec':'#fff2f0ec');
   else line(x,y,x+22,y-3,'#fff2bb66',1)
  }
  g.restore()
 }
 if(course===14&&me.cheer>0){
  g.save();g.globalAlpha=fadeRange(me.cheer,0,.25);
  for(let j=0;j<54;j++){
   const u=mod(clock*1.3+j*.267,1),x=j%2?630:10;
   box(x+(320-x)*u*.8,290-sin(u*3)*((j*17)%170+96),3,4,[gold,white,red][j%3])
  }
  g.restore()
 }
}
