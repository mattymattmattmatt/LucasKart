// Automated regression suite. Each check opens its own page.
// usage: node tools/qa/check.js [name filter] [part] [parts]
const {serve,open,pilot,chromium}=require('./lib');
const only=process.argv[2],part=+(process.argv[3]||0),parts=+(process.argv[4]||1);
const phone={viewport:{width:844,height:390},hasTouch:true,isMobile:true};
const small={viewport:{width:640,height:360}};
const eq=(a,b,why)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${why}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)};
const ok=(v,why)=>{if(!v)throw Error(why)};
// Take over the frame loop, so simulated time is exact.
const park=page=>page.evaluate(()=>new Promise(r=>{const raf=requestAnimationFrame;window.qaRaf=raf.bind(window);requestAnimationFrame=()=>0;setTimeout(r,80)}));
const sim=`window.qaGrid=(c=7)=>{story=false;choose(c);start();auto=false;for(let i=1;i<cars.length;i++){cars[i].x=60;cars[i].top=1}count=0;clock=6;keys={ArrowUp:1}};
 window.qaStep=s=>{for(let i=0;i<Math.round(s*90);i++)update(1/90)}`;

// Devices in one Wi-Fi room. The Android bridge is stood in for by a
// BroadcastChannel with the same calls and the same message size limits.
const bridge=()=>{
 const ch=new BroadcastChannel('kart'),self=Math.random();let q=[],host=false,open=false,seats=[],mine=0;
 const put=(id,m)=>q.push(id+':'+m+'\n');
 ch.onmessage=({data:{to,from,m}})=>{
  if(!open)return;
  if(host&&to==='host'){let i=seats.indexOf(from);if(m==='!knock'){if(i<0)i=seats.push(from)-1;put(i+1,'!in');ch.postMessage({to:from,m:'!joined '+(i+1)});return}
   if(i>=0){if(m.length>384)window.qaLong=m.length;put(i+1,m)}}
  else if(!host&&(to===self||to==='all')){if(!mine&&!m.startsWith('!joined'))return;if(m.startsWith('!joined'))mine=1;if(m.length>28000)window.qaLong=m.length;put(0,m)}
 };
 window.KartLan={invite:'',open(d){open=true;host=!d;if(host)put(0,'!room 192.168.1.20 4321');else ch.postMessage({to:'host',from:self,m:'!knock'});return true},
  close(){if(open&&!host)ch.postMessage({to:'host',from:self,m:'!out'});open=false;q=[];mine=0},lock(){},kick(){window.qaKicked=(window.qaKicked||0)+1},
  send(id,m){const go=()=>ch.postMessage(host?{to:id<0?'all':seats[id-1],m}:{to:'host',from:self,m});window.qaDelay?setTimeout(go,window.qaDelay):go()},drain(){const v=q.join('');q=[];return v}}
};
const press=(p,re,n=0)=>p.evaluate(async({re,n})=>{
 for(let k=0;k<80;k++){
  const old=enamelButton;const seen=[];enamelButton=(x,y,w,h,l,c)=>{seen.push([l,buttons[buttons.length-1]]);return old(x,y,w,h,l,c)};
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));enamelButton=old;
  const hit=seen.filter(([l])=>new RegExp(re,'i').test(l))[n];if(hit){hit[1].fn();return true}
  await new Promise(r=>setTimeout(r,50))
 }
 throw Error('no button '+re+' on '+state)
},{re,n});
async function room(b,s,n,{context=small,game}={}){
 const ctx=await b.newContext(context),errors=[],pages=await Promise.all([...Array(n)].map(async(_,i)=>{
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push('device '+i+': '+e.message));await p.addInitScript(bridge);
  await p.goto(`http://127.0.0.1:${s.address().port}/index.html?road=${i&&n<3?'gpu':'classic'}`);await p.waitForFunction('window.kartReady',null,{timeout:90000});await p.evaluate(pilot);
  return p
 }));
 const [host,...guests]=pages;
 await host.evaluate(g=>wifi.open(g),game);await press(host,'host');await host.waitForTimeout(200);
 for(const g of guests){
  await g.evaluate(()=>wifi.open());await press(g,'join');await g.waitForTimeout(60);
  await g.evaluate(()=>{for(const d of '0204321')wifi.key('Digit'+d);wifi.key('Enter')})
 }
 return {ctx,pages,host,guests,errors}
}

const checks={
 async 'driving rules'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={};
   // Turbo tiers by charge time on a clean road.
   const release=charge=>{qaGrid();me.v=150;me.x=0;me.slide=1;me.shifted=true;me.drift=charge;keys={ArrowUp:1};update(1/90);return round(me.boost*100)/100};
   out.tiers=[.5,.9,1.6,2.38].map(release);
   // Holding stops at gold. Swinging the steering goes on to orange and violet.
   const charge=steer=>{qaGrid();me.v=150;let tm=0;const at=[];steerInput=()=>steer(tm);keys={ArrowUp:1,ShiftLeft:1};
    while(at.length<3&&tm<4){const a=driftTier(me.drift);me.x=0;me.v=150;update(1/90);tm+=1/90;if(driftTier(me.drift)>a)at.push(round(tm*100)/100)}return at};
   out.held=charge(()=>1);out.charge=charge(s=>floor(s/.3)%2?.3:1);out.shaky=charge(s=>floor(s/.1)%2?.75:1);steerInput=()=>0;
   // Tricks: only in the air, once per jump, paid on landing.
   qaGrid();ramps.length=0;pads.length=0;attractions.length=0;
   me.v=150;me.air=.85;keys={ArrowUp:1};update(1/90);keys.ShiftLeft=1;update(1/90);out.trick=me.tricked&&me.trick>.3;me.boost=0;
   delete keys.ShiftLeft;for(let i=0;i<90&&me.air;i++)update(1/90);out.trickBoost=me.boost>1;out.tricks=me.run.stats.tricks;
   // Slipstream after one second in the pocket, not beside it.
   const tow=dx=>{qaGrid();ramps.length=0;pads.length=0;attractions.length=0;me.x=0;let n=0;for(;n<150&&!me.run.stats.drafts;n++){me.v=150;me.boost=0;cars[1].s=me.s+40;cars[1].x=me.x+dx;cars[1].v=150;cars[1].air=0;update(1/90)}return me.run.stats.drafts?round(n/9)/10:0};
   out.tow=[tow(0),tow(20)];
   // Rocket start window.
   const rocket=press=>{story=false;choose(7);start();auto=false;keys={};while(count>0){if(count<=press)keys.ArrowUp=1;update(1/90)}return round(me.v)};
   out.rocket=[3,2,1.3,.8].map(rocket);
   // Roulette locks the item for .8 s.
   qaGrid();me.hold=true;me.item=16;me.charges=2;me.rollT=.8;use(me);out.locked=me.charges;qaStep(.9);use(me);out.fired=me.charges;
   // Horn moves only the kart just ahead.
   qaGrid();cars[1].s=me.s+40;cars[1].x=me.x;cars[1].lane=0;cars[2].s=me.s+300;cars[2].x=me.x;cars[2].lane=0;horn();out.horn=[abs(cars[1].lane)>10,cars[2].lane];
   return out
  });
  eq(r.tiers,[0,.78,1.25,1.9],'drift boosts');
  ok(r.held.length===1&&r.held[0]>.5&&r.held[0]<.7,'a held drift reaches gold only '+r.held);eq(r.shaky,r.held,'small wobbles do not count');
  ok(r.charge.length===3&&r.charge[0]>.5&&r.charge[0]<.7&&r.charge[1]>1&&r.charge[1]<1.4&&r.charge[2]>1.6&&r.charge[2]<2.1,'rocked drift charge times '+r.charge);
  ok(r.trick&&r.trickBoost&&r.tricks===1,'trick '+JSON.stringify(r));
  ok(r.tow[0]>=.9&&r.tow[0]<=1.2&&!r.tow[1],'slipstream '+r.tow);
  eq(r.rocket.map(v=>v>=85?2:v>=45?1:0),[0,2,1,0],'rocket start');
  eq([r.locked,r.fired],[2,1],'roulette');eq(r.horn,[true,0],'horn');
  return errors
 },
 async 'existing saves'(b,s){
  const init=()=>{if(localStorage.seeded)return;localStorage.seeded=1;for(let i=1;i<=16;i++)localStorage['lucaskart.road.v2.'+i]=60+i;localStorage.lucasPrefs=JSON.stringify({tilt:false,sensitivity:2,music:1,fx:3,pace:2,radar:false,stick:0,fastRoad:false})};
  const {page,errors}=await open(b,s,{context:small,init});
  const keep=await page.evaluate(()=>({...localStorage}));
  const p=await page.evaluate(()=>{choose(4);return {best,prefs:{...prefs}}});
  eq(p.best,65,'best time');eq([p.prefs.tilt,p.prefs.sensitivity,p.prefs.music,p.prefs.fx,p.prefs.pace,p.prefs.radar],[false,2,1,3,2,false],'settings');
  ok(p.prefs.messages===true&&p.prefs.action===true,'new settings default on');
  await page.reload();await page.waitForFunction('window.kartReady');
  const after=await page.evaluate(()=>({...localStorage}));
  for(const k in keep)eq(after[k],keep[k],'save '+k);
  return errors
 },
 async 'every menu'(b,s){
  const {page,errors}=await open(b,s,{context:small});
  const seen=await page.evaluate(async()=>{
   const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const done=[];
   for(const p of ['home','options','menu','courses','tour','garage','family','credits','options']){go(p);await wait();if(state===p)done.push(p)}
   return done
  });
  ok(seen.length>=7,'menus opened: '+seen);return errors
 },
 async 'every kart effect draws'(b,s){
  // Draw each kart state, for the player and a rival, and catch any script error.
  const {page,errors}=await open(b,s,{context:small,query:'?road=classic'});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const bad=[],states={immune:{immune:1},guard:{guard:2},sun:{sun:2,immune:2},boost:{boost:1},spin:{spin:.6},air:{air:.4},trick:{air:.4,trick:.3,trickLen:.5,trickDir:1,tricked:true},
    drift1:{slide:1,drift:.9},drift2:{slide:1,drift:1.7},drift3:{slide:-1,drift:2.39},draft:{draft:.9},roll:{hold:true,item:6,charges:1,rollT:.5}};
   let n=0;
   for(const c of [7,9])for(const k in states)for(const who of [0,1]){
    qaGrid(c);cars[1].s=me.s+30;cars[1].x=10;cars[1].v=me.v=140;qaStep(.05);Object.assign(cars[who],states[k]);
    try{buttons=[];world();hud();n++}catch(e){bad.push(k+'/'+who+': '+e.message)}
   }
   for(let id=0;id<17;id++){qaGrid(7);me.hold=true;me.item=id;me.charges=1;me.rollT=0;try{use(me);for(let i=0;i<20;i++){update(1/90);buttons=[];world();hud()}n++}catch(e){bad.push('item '+id+': '+e.message)}}
   return {bad,n}
  });
  ok(!r.bad.length,r.bad.slice(0,6).join(' | '));eq(r.n,65,'states drawn');return errors
 },
 async 'touch controls'(b,s){
  const {page,errors}=await open(b,s,{context:phone});
  await page.evaluate(()=>{story=false;choose(7);start();raceQuality.level=1});
  await page.waitForFunction('wide>40');
  await page.waitForFunction('count<1.95&&count>0');await page.touchscreen.tap(422,200);
  await page.waitForFunction('count===0',null,{timeout:25000});
  const speed=await page.evaluate(()=>me.v);ok(speed>45,'tap rocket start gave '+speed);
  await page.evaluate(()=>{me.hold=true;me.item=16;me.charges=2;me.rollT=0;me.spin=0});
  await page.touchscreen.tap(640,300);await page.waitForTimeout(60);
  eq(await page.evaluate(()=>me.charges),1,'tap right uses the item');
  await page.evaluate(()=>{me.air=.7;me.tricked=false;me.spin=0});
  await page.touchscreen.tap(160,150);await page.waitForFunction('me.tricked',null,{timeout:1500});
  // Buttons follow the wider frame.
  const spot=await page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(r));const b=canvas.getBoundingClientRect(),z=buttons.find(z=>z.fn===pause);return [b.left+(z.x+z.w/2+wide)*b.width/(W+2*wide),b.top+(z.y+z.h/2)*b.height/H]});
  await page.touchscreen.tap(...spot);await page.waitForFunction("state==='pause'",null,{timeout:2000});
  return errors
 },
 // One tap with tilt steering, one held R1 on a controller, on the road and in battle.
 async 'rocking a drift charges violet'(b,s){
  const {page,errors}=await open(b,s,{context:phone});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={},tip=v=>{tilt=v;lastTilt=performance.now()};
   const go=(begin,steer,end,step,kart)=>{let top=0,tm=0;const c=kart();steer(.9);begin();
    for(;tm<4&&(tm<.3||c.slide);tm+=1/90){steer(end&&tm>end?.9:floor(tm/.3)%2?.3:.9);if(state==='race'){c.x=0;c.v=150}else{c.px=0;c.py=0;c.v=120}step(1/90);top=max(top,driftTier(c.drift))}
    return [top,round(tm*10)/10,round(c.boost*10)/10]};
   const race=()=>me,arena=()=>battle.karts[0];
   qaGrid();out.tap=go(()=>tapHalf(100),tip,.01,update,race);
   qaGrid();out.rock=go(()=>tapHalf(100),tip,1.6,update,race);
   padMode=false;gameMode='battle';battle.arena=0;battle.start();battle.ready=.01;for(let i=0;i<5;i++)battle.step(1/90);battle.karts.slice(1).forEach(k=>k.hide=k.immune=99);
   battle.karts[0].v=120;out.arena=go(()=>battle.tap(100),tip,1.6,battle.step,arena);battle.leave('arcade');
   // A controller: hold R1 (bit 5) and swing the stick.
   padsChanged(3,-1,-1,-1);qaGrid();let bits=1|1<<5;const stick=v=>padEvent(3,bits,v,0,0,0);
   let n=0;out.pad=(()=>{me.v=150;let top=0;for(let tm=0;tm<2.2;tm+=1/90){stick(floor(tm/.3)%2?.1:.9);me.x=0;me.v=150;update(1/90);top=max(top,driftTier(me.drift))}bits=1;stick(0);update(1/90);return [top,round(me.boost*10)/10]})();
   return out
  });
  eq([r.tap[0],r.rock[0],r.arena[0],r.pad[0]],[1,3,3,3],'turbo levels');
  ok(r.tap[1]<1.1&&r.rock[1]>1.6&&r.rock[1]<3,'rocking keeps a tapped drift going '+JSON.stringify(r));
  eq([r.rock[2],r.pad[1]],[1.9,1.9],'violet boost');
  return errors
 },
 async 'keyboard race to results'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{
   story=false;choose(0);start();auto=false;let n=0,roll=0;
   while(state==='race'&&n++<90*300){qaPilot(1);update(1/90);if(finT)roll+=1/90}
   renderScale(2);buttons=[];renderRace();
   return {state,finishPlace,roll,done:cars.filter(c=>c.projected>0).length,buttons:buttons.length,saved:+localStorage['lucaskart.road.v2.1'],clock}
  });
  eq(r.state,'end','state');ok(r.roll>4&&r.roll<5.2,'roll on '+r.roll);eq([r.done,r.buttons],[8,4],'results');ok(abs(r.saved-r.clock)<.001,'best saved');
  function abs(v){return Math.abs(v)}
  return errors
 },
 async 'story stage'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{
   story=true;stage=0;course=chapters[0][0];start();auto=false;let n=0;
   renderRace();while(state==='race'&&n++<90*300){qaPilot(1);update(1/90);if(n%900===0){buttons=[];renderRace()}}
   renderScale(2);buttons=[];if(state==='result')result();return {state,cleared:book.cleared,won}
  });
  eq(r.state,'result','state');ok(!r.won||r.cleared>=1,'progress saved');return errors
 },
 ...Object.fromEntries([2,3,4].map(n=>['split screen for '+n,async(b,s)=>{
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(n=>{
   const ids=[3,4,5,6].slice(0,n);split.changed(...ids);split.open();
   for(const id of ids){split.event(id,1,0,0,0,0);split.event(id,0,0,0,0,0)}
   const locked=state;gameMode='quick';choose(8);start();renderScale(raceQuality.scale());split.draw();
   let k=0;const out={locked};
   while(state==='race'&&k<90*330){
    for(let i=0;i<n;i++){
     const c=cars[i],e=wrapAngle(tangent(c.s+62)-c.heading)*2.3+clamp(-c.x*.02,-.5,.5);
     split.event(ids[i],1|(c.air>.4&&floor(clock*9)&1?32:0),clamp(e,-1,1),0,0,0)
    }
    update(1/90);if(++k%900===0){buttons=[];split.draw()}
   }
   renderScale(2);buttons=[];split.overlay();
   return {...out,state,karts:cars.length,laps:cars.slice(0,n).map(c=>c.lap),tricks:cars.slice(0,n).reduce((a,c)=>a+c.run.stats.tricks,0),wide}
  },n);
  eq([r.locked,r.state,r.karts],['modes','end',8],'flow');eq(r.laps,Array(n).fill(3),'laps');ok(r.tricks>0,'pad tricks');eq(r.wide,0,'split stays 16:9');return errors
 }])),
 async 'arcade by keyboard and touch'(b,s){
  const {page,errors}=await open(b,s,{context:phone});
  const r=await page.evaluate(async()=>{
   const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),out={open:[],back:[],reach:{}};
   go('arcade');await wait();const n=buttons.length;
   for(let i=0;i<n;i++){
    go('arcade');await wait();buttons[i].fn();await wait();const at=state;out.open.push(at+(at==='menu'?':'+gameMode:''));
    let hops=0;while(!['arcade','home'].includes(state)&&hops++<6){action('Escape');await wait()}out.back.push(state)
   }
   // Every button on each new page can be reached with a D-pad.
   for(const p of ['arcade','cups','trophies','cheats','code','arenas']){
    go(p);padMode=true;focusPage='';await wait();const total=buttons.length,seen=new Set([padFocus]),todo=[padFocus];
    while(todo.length){const at=todo.pop();for(const d of [12,13,14,15]){padFocus=at;padMove(d);if(!seen.has(padFocus)){seen.add(padFocus);todo.push(padFocus)}}if(state!==p)break}
    out.reach[p]=[seen.size,total]
   }
   return out
  });
  ok(r.open.length>=8,'hub entries '+r.open);
  for(const want of ['menu:quick','menu:cup','menu:trial','menu:battle','trophies','cheats'])ok(r.open.includes(want),'hub opens '+want+' in '+r.open);
  ok(r.back.every(v=>v==='arcade'||v==='home'),'back from '+r.open+' gave '+r.back);
  for(const [p,[seen,total]] of Object.entries(r.reach))eq(seen,total,'pad reach on '+p);
  return errors
 },
 async 'grand prix'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{
   pick=6;cup.begin(1);const out={courses:[],ids:[],states:[]};
   for(let k=0;k<3;k++){
    out.courses.push(course);out.ids.push(cars.map(c=>c.id).join());auto=false;let n=0;while(state==='race'&&n++<90*300){qaPilot(1);update(1/90)}
    out.states.push(state);renderScale(2);for(let i=0;i<40;i++){t+=.2;buttons=[];pages[state]()}
    if(k<2){for(let g=0;g<4&&state!=='race';g++){cup.next();}}
   }
   for(let g=0;g<4&&state!=='podium';g++)cup.next();
   for(let i=0;i<30;i++){t+=.2;buttons=[];pages[state]?.()}
   return {...out,end:state,points:cup.rows.map(r=>r.points).reduce((a,b)=>a+b),mine:cup.rows[0].rank,metal:arcade.cupMetal(1),want:cups[1].courses}
  });
  eq(r.courses,r.want,'cup order');eq(new Set(r.ids).size,1,'same eight karts all cup');eq(r.states,Array(3).fill('standings'),'standings');
  eq([r.end,r.points],['podium',3*39],'podium');eq(r.metal>0,r.mine<3,'trophy matches place '+r.mine);return errors
 },
 async 'time trial'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{
   const run=()=>{gameMode='trial';story=false;choose(7);start();auto=false;let n=0;while(state==='race'&&n++<90*300){qaPilot(1);update(1/90);if(n%700===0){buttons=[];world();hud()}}renderScale(2);buttons=[];renderRace();return state};
   const real=familyGhosts[7].t;familyGhosts[7].t=999;const out={family:familyGhosts.length,first:run(),karts:cars.length,t:trials.bestTime(7)};
   const save=JSON.parse(Object.entries(localStorage).find(([k])=>/ghost\.8$/.test(k))?.[1]||'null');out.ghost=save?.t;out.medal=trials.medal(7);out.own=trials.load(7).own;familyGhosts[7].t=real;
   out.again=run();out.kept=trials.bestTime(7)<=out.t;out.quick=+localStorage['lucaskart.road.v2.8']||0;
   for(let i=0;i<17;i++){const g0=familyGhosts[i],line=ghostCode.open(g0.d);if(!(line.length>50&&g0.t>40&&g0.t<130))throw Error('ghost '+i)}
   return out
  });
  eq([r.family,r.first,r.karts,r.again],[17,'end',1,'end'],'trial');ok(r.t>40&&r.kept,'time '+r.t);ok(Math.abs(r.ghost-r.t)<.02,'ghost saved '+r.ghost+' for '+r.t);ok(r.own,'race your own best');return errors
 },
 async 'replay and demo'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);
  const r=await page.evaluate(async()=>{
   const wait=n=>new Promise(async r=>{for(let i=0;i<n;i++)await new Promise(q=>requestAnimationFrame(q));r()});
   gameMode='quick';story=false;choose(3);start();auto=false;let n=0;while(state==='race'&&n++<90*300){qaPilot(1);update(1/90)}
   const before=JSON.stringify([finishPlace,me.finishTime,cars.map(c=>c.id)]);await wait(3);replay.open();await wait(12);const playing=state;replay.at=20;await wait(6);replay.close();await wait(3);
   const same=before===JSON.stringify([finishPlace,me.finishTime,cars.map(c=>c.id)]),back=state;
   go('home');await wait(3);const was=[course,pick,gameMode].join();demo.prime(12);await wait(20);const showing=state;demo.poke();await wait(4);
   return {playing,back,same,showing,home:state,kept:was===[course,pick,gameMode].join()}
  });
  eq([r.playing,r.back,r.same],['replay','end',true],'replay');eq([r.showing,r.home],['demo','home'],'demo');return errors
 },
 async 'cheats and secret circuit'(b,s){
  const {page,errors}=await open(b,s,{context:small,query:'?road=classic'});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{
   const out={drawn:0,hidden:circuitOpen(16)};
   for(const c of cheats.list){
    go('code');for(const l of c.code)cheats.type(l);if(!cheats.has(c.i)||!cheats.on(c.i))throw Error('code for '+c.name);
    gameMode='quick';choose(c.i%15);start();auto=false;for(let i=0;i<900;i++){qaPilot(1);update(1/90);if(i%150===0){buttons=[];world();hud()}}
    out.drawn++;cheats.set(c.i,false)
   }
   // Speed and item cheats stay out of the record books.
   cheats.set(3,true);choose(5);start();auto=false;let n=0;while(state==='race'&&n++<90*300){qaPilot(1);update(1/90)}out.saved=localStorage['lucaskart.road.v2.6']||null;cheats.set(3,false);
   for(const l of 'uRdLuZAB')cheats.type(l);out.open=circuitOpen(16);choose(16);start();auto=false;n=0;while(state==='race'&&n++<90*300){qaPilot(1);update(1/90);if(n%900===0){buttons=[];world();hud()}}
   out.end=state;return out
  });
  eq([r.drawn,r.hidden,r.open,r.saved,r.end],[11,false,true,null,'end'],'cheats');return errors
 },
 ...Object.fromEntries(['classic','gpu'].map(road=>['battle on '+road,async(b,s)=>{
  const {page,errors}=await open(b,s,{context:small,query:'?road='+road});await park(page);
  const r=await page.evaluate(()=>{
   const out={ends:[],wins:0},draw=()=>{buttons=[];renderScale(1);pages.battle()};gameMode='battle';prefs.pace=2;
   for(let a=0;a<4;a++){
    battle.arena=a;battle.start();for(let i=0;i<600&&battle.phase==='ready';i++){battle.step(1/60);if(i%80===0)draw()}
    battle.karts[0].player=0;let n=0;
    while(battle.phase==='play'&&n++<90*245){battle.step(1/90);if(n%400===0)draw();for(const c of battle.karts)if(c.balloons>0&&(c.px<130||c.px>894||c.py<130||c.py>894||!isFinite(c.px)))throw Error('kart left arena '+a)}
    battle.karts[0].player=1;draw();for(let i=0;i<150;i++)battle.step(1/90);battle.key('Enter');draw();out.ends.push(battle.phase+battle.karts.filter(c=>c.balloons>0).length)
   }
   // Fire every item by hand, then win one properly.
   battle.start();battle.ready=.01;battle.step(.02);const c=battle.karts[0];
   for(const id of [...battle.kit,2])for(const back of [false,true]){c.item=id;c.hold=true;c.charges=1;c.rollT=c.spin=0;c.balloons=3;battle.karts.slice(1).forEach(o=>{o.hold=false;o.delay=9;o.balloons=3});battle.fire(c,back);if(c.hold)throw Error('item '+id);for(let i=0;i<40;i++)battle.step(1/90);draw()}
   if(battle.phase==='play')battle.hold();const paused=battle.phase;draw();if(paused==='pause')battle.hold();
   battle.start();battle.ready=.01;battle.step(.02);const before=battle.wins[battle.arena];for(const o of battle.karts.slice(1)){o.balloons=1;o.immune=o.can=o.hide=o.air=0;battle.pop(o,battle.karts[0],30)}
   out.won=[battle.phase,battle.winner===battle.karts[0],battle.wins[battle.arena]-before,paused];
   // The next race paints its own circuit again.
   battle.leave('arenas');buttons=[];pages.arenas();gameMode='quick';choose(2);start();out.race=[state,preparing===2,shotPose,lens.live||!!ground];renderRace();return out
  });
  ok(r.ends.every(v=>/^results[1-4]$/.test(v)),'battles end '+r.ends);eq(r.won,['over',true,1,'pause'],'a win counts');eq(r.race,['race',true,null,true],'racing after battle');return errors
 }])),
 // The seven battle items, one rule at a time, in an empty corner of the ice.
 async 'battle items'(b,s){
  const {page,errors}=await open(b,s,{context:small,query:'?road=classic'});await park(page);
  const r=await page.evaluate(()=>{
   const [BALL,FOOTY,SOAP,CHOC,CAN,SHOE,MASK]=battle.kit,out={},run=(n,each)=>{for(let i=0;i<n;i++){battle.step(1/90);each?.(i)}};
   const place=(c,x,y,a=0)=>{Object.assign(c,{px:x,py:y,heading:a,velocity:a,cam:a,v:0,kx:0,ky:0,player:9,immune:0,spin:0,hop:0,air:0,leap:0,airSpan:0,boost:0,can:0,hide:0,hold:false,item:null,rollT:0,balloons:3})};
   gameMode='battle';auto=false;battle.arena=3;
   const set=(...spots)=>{battle.start();auto=false;battle.ready=.01;battle.step(.02);battle.crates.forEach(o=>o.wait=99);battle.karts.forEach((c,i)=>place(c,...(spots[i]||[160+i*60,870])));return battle.karts};
   const give=(c,id)=>{c.item=id;c.hold=true;c.charges=1;c.rollT=0};
   // Basketball: flies ahead, bounces off a wall and comes back
   let k=set([600,440],[690,440]);out.kit=battle.kit.map(id=>battle.name(id)+(img['battle'+(id-30)].width===256&&/^#/.test(hues[id])));give(k[0],BALL);battle.fire(k[0]);run(45);out.ball=[k[1].balloons,k[1].struck===BALL,k[0].pops];
   k=set([600,440],[500,440]);give(k[0],BALL);battle.fire(k[0],true);run(45);out.behind=k[1].balloons;
   k=set([840,440]);give(k[0],BALL);battle.fire(k[0]);run(60);const q=battle.items[0];out.bounce=[q.bounces>0,q.dx<0];
   // Footy: bends towards a rival who is off to one side
   k=set([500,440],[660,540]);give(k[0],FOOTY);battle.fire(k[0]);out.homing=battle.items[0].target===k[1];run(120);out.footy=[k[1].balloons,k[1].struck===FOOTY];
   // Soap: waits on the ground behind, and can be lobbed ahead instead
   k=set([600,440]);give(k[0],SOAP);battle.fire(k[0]);run(30);const bar=battle.items[0];out.soap=[bar.x<590,bar.z===0];place(k[1],bar.x-40,440,0);k[1].v=170;run(40);out.slip=[k[1].balloons,k[1].struck===SOAP,battle.items.length];
   k=set([500,440]);give(k[0],SOAP);battle.fire(k[0],true);let high=0;run(60,()=>high=max(high,battle.items[0].z));out.lob=[battle.items[0].x>560,high>9,battle.items[0].z];
   k=set([500,440]);for(let i=0;i<20;i++){give(k[0],SOAP);battle.fire(k[0]);run(2)}out.bars=battle.items.length;
   // Chocolate is a boost
   k=set([500,440]);give(k[0],CHOC);battle.fire(k[0]);run(60);out.choc=k[0].v>190;
   // Soft drink: shots do nothing, and touching a rival pops them
   k=set([500,440],[600,440]);give(k[0],CAN);battle.fire(k[0]);give(k[1],BALL);k[1].heading=Math.PI;battle.fire(k[1]);run(40);out.can=[k[0].balloons,k[0].can>6];place(k[1],k[0].px+9,k[0].py);run(3);out.barge=[k[1].balloons,k[0].balloons];run(630);out.flat=k[0].can;
   // Shoe: over a wall and over a shot
   k=set([600,440],[800,440]);give(k[0],SHOE);battle.fire(k[0]);let top=0;give(k[1],BALL);k[1].heading=Math.PI;run(20);battle.fire(k[1]);run(110,()=>top=max(top,jump(k[0])*(k[0].leap||0)));out.shoe=[top>40,k[0].balloons];run(40);out.land=[k[0].air,k[0].leap];
   // Coming down on the big concrete block, the kart rides over it with no sudden shove
   battle.arena=1;k=set([512,512]);Object.assign(k[0],{air:.3,airSpan:1.5,leap:46,v:120,heading:.3,velocity:.3});let shove=0,x=512,y=512;run(200,()=>{shove=max(shove,hypot(k[0].px-x,k[0].py-y));x=k[0].px;y=k[0].py});out.roof=[shove<3.5,k[0].air,hypot(x-512,y-512)>50];battle.arena=3;
   // Balaclava: takes an item, can't be hit, and rivals pass through
   k=set([500,440],[640,440]);give(k[1],CAN);give(k[0],MASK);battle.fire(k[0]);out.steal=[k[0].item===CAN,k[1].hold,k[0].hide>6];out.miss=[battle.pop(k[0],k[1],BALL),k[0].balloons];give(k[1],FOOTY);battle.fire(k[1]);out.lost=battle.items[0].target!==k[0];run(600);out.seen=k[0].hide;
   // Two shots that meet cancel each other out
   k=set([500,440],[700,440]);give(k[0],BALL);give(k[1],BALL);k[1].heading=Math.PI;battle.fire(k[0]);battle.fire(k[1]);run(60);out.clash=[battle.items.length,k[0].balloons,k[1].balloons];
   battle.leave('arenas');return out
  });
  eq(r.kit,['BASKETBALLtrue','YELLOW FOOTYtrue','BAR OF SOAPtrue','CHOCOLATE BARtrue','SOFT DRINKtrue','BASKETBALL SHOEtrue','BALACLAVAtrue'],'the kit');
  eq(r.ball,[2,true,1],'basketball hits');eq(r.behind,2,'basketball thrown behind');eq(r.bounce,[true,true],'basketball bounces');eq(r.homing,true,'footy picks a target');eq(r.footy,[2,true],'footy hits');
  eq(r.soap,[true,true],'soap drops behind');eq(r.slip,[2,true,0],'soap slips');eq(r.lob,[true,true,0],'soap lobs');eq(r.bars,14,'soap limit');eq(r.choc,true,'chocolate boosts');
  eq(r.can,[3,true],'soft drink blocks');eq(r.barge,[2,3],'soft drink barges');eq(r.flat,0,'soft drink runs out');eq(r.shoe,[true,3],'shoe clears a shot');eq(r.land,[0,0],'shoe lands');eq(r.roof,[true,0,true],'rides over a block');
  eq(r.steal,[true,false,true],'balaclava steals');eq(r.miss,[false,3],'hidden karts are safe');eq(r.lost,true,'footy ignores hidden karts');eq(r.seen,0,'balaclava runs out');eq(r.clash,[0,3,3],'shots cancel');return errors
 },
 async 'battle by touch'(b,s){
  const {page,errors}=await open(b,s,{context:phone});
  await page.evaluate(()=>{prefs.tilt=false;gameMode='battle';battle.arena=2;go('arenas')});await page.waitForTimeout(500);
  const press=async want=>{const spot=await page.evaluate(want=>{const b=canvas.getBoundingClientRect(),z=buttons[want<0?buttons.length+want:want];return [b.left+(z.x+z.w/2+wide)*b.width/(W+2*wide),b.top+(z.y+z.h/2)*b.height/H]},want);await page.touchscreen.tap(...spot)};
  await press(-1);await page.waitForFunction("state==='battle'");await page.evaluate(()=>{raceQuality.level=1;battle.ready=.05});
  await page.waitForFunction("battle.phase==='play'",null,{timeout:20000});await page.waitForFunction('battle.karts[0].v>60',null,{timeout:15000});
  await page.evaluate(()=>{const c=battle.karts[0];battle.karts.slice(1).forEach(o=>{o.hold=false;o.delay=99});c.item=33;c.hold=true;c.charges=1;c.rollT=c.spin=c.boost=0;c.balloons=3;c.immune=3});
  await page.touchscreen.tap(560,300);await page.waitForFunction('battle.karts[0].charges===0&&battle.karts[0].boost>0',null,{timeout:4000});
  await page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(r))});await press(await page.evaluate(()=>buttons.findIndex(z=>z.fn===battle.hold)));await page.waitForFunction("battle.phase==='pause'",null,{timeout:4000});
  await page.waitForTimeout(250);await press(0);await page.waitForFunction("battle.phase==='play'",null,{timeout:4000});
  return errors
 },
 async 'four pads in battle'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);
  const r=await page.evaluate(()=>{
   const ids=[3,4,5,6];split.changed(...ids);split.open();for(const id of ids){split.event(id,1,0,0,0,0);split.event(id,0,0,0,0,0)}
   gameMode='battle';go('arenas');buttons=[];pages.arenas();battle.arena=1;battle.start();battle.ready=.01;const moved=battle.karts.map(c=>[c.px,c.py]);
   for(let k=0;k<200;k++){ids.forEach((id,i)=>split.event(id,1,.4-i*.2,0,0,0));battle.step(1/90)}renderScale(1);buttons=[];pages.battle();
   const far=battle.karts.map((c,i)=>hypot(c.px-moved[i][0],c.py-moved[i][1])>30),seats=battle.karts.map(c=>c.player);
   split.event(5,512,0,0,0,0);const paused=battle.phase;buttons=[];pages.battle();split.event(5,0,0,0,0,0);split.event(3,512,0,0,0,0);const on=battle.phase;
   split.changed(3,4,5);const lost=battle.phase;split.changed(3,4,5,6);buttons=[];pages.battle();battle.leave('modes');return {far,seats,paused,on,lost,state}
  });
  eq(r,{far:[true,true,true,true],seats:[1,2,3,4],paused:'pause',on:'play',lost:'pause',state:'modes'},'pads');return errors
 },
...Object.fromEntries([20,77,4242].map(seed=>['random mashing '+seed,async(b,s)=>{
  // A child with the keyboard: hundreds of presses anywhere must never throw.
  const {page,errors}=await open(b,s,{context:small,query:'?road=classic'});
  const seen=await page.evaluate(async seed=>{
   const roll=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return (seed>>8)%n},seen={},raf=()=>new Promise(r=>requestAnimationFrame(r));
   const codes=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Enter','Space','Escape','KeyP','KeyR','KeyE','KeyB','KeyG'];document.querySelectorAll('dialog').forEach(d=>d.showModal=()=>{});
   const pageNames=['arcade','cups','trophies','cheats','code','arenas','menu','courses','tour','options','family','garage'];
   let n=0;
   while(n<700){
    if(++n%25===0&&state!=='lan'){gameMode=['quick','cup','trial','battle'][roll(4)];story=false;if(roll(3)===0){choose(roll(15));start()}else if(roll(3)===0)battle.start();else go(pageNames[roll(pageNames.length)])}
    else if(roll(3)===0&&buttons.length){const z=buttons[roll(buttons.length)];if(!z.onRelease)z.fn()}else action(codes[roll(codes.length)]);
    seen[state]=(seen[state]||0)+1;if(n%4===0)await raf();
    if(roll(20)===0){for(let i=0;i<9000&&state==='race';i++)update(1/45);for(let i=0;i<900&&battle.running;i++)battle.step(1/90)}
    if(state==='lan'&&roll(6)===0)wifi.exit()
   }
   return seen
  },seed);
  ok(Object.keys(seen).length>=12,'pages visited '+JSON.stringify(seen));return errors
 }])),
 async 'no-GPU fallback'(b,s){
  const {page,errors}=await open(b,s,{context:small,query:'?road=classic'});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{story=false;choose(3);start();auto=false;for(let i=0;i<900;i++){qaPilot();update(1/90)}renderScale(raceQuality.scale(),raceSides());renderRace();
   const p=g.getImageData(320,330,1,1).data;return {gpu:lens.live,ground:!!ground,width:canvas.width,lit:p[0]+p[1]+p[2]}});
  eq([r.gpu,r.ground,r.width],[false,true,640],'software path');ok(r.lit>30,'road drawn');return errors
 },
 async 'graphics memory loss'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);
  const r=await page.evaluate(async()=>{
   const nap=ms=>new Promise(r=>setTimeout(r,ms));
   story=false;choose(5);start();auto=false;for(let i=0;i<1200;i++){qaPilot();update(1/90)}
   const before=coins.filter(o=>o.taken).length,live=lens.live;lens.lose();await nap(250);const gone=lens.live;lens.restore();await nap(1500);
   const kept=coins.filter(o=>o.taken).length;return {live,gone,back:lens.live,before,kept,state}
  });
  eq([r.live,r.gone,r.back],[true,false,true],'context');ok(r.kept>=r.before,'coins kept '+r.before+'>'+r.kept);
  return errors.filter(e=>!/CONTEXT_LOST|context lost/i.test(e))
 },
 async 'two-device race'(b,s){
  const {pages,errors}=await room(b,s,2),[host,guest]=pages;
  for(const p of pages)await p.evaluate(()=>{raceQuality.level=1});
  await press(guest,'ready');await host.waitForTimeout(150);await press(host,'start|race|go');
  await Promise.all(pages.map(p=>p.waitForFunction("state==='race'&&count===0",null,{timeout:20000})));
  await Promise.all(pages.map(p=>p.evaluate(()=>{auto=true;window.qaDrive=setInterval(()=>{qaPilot(1);if(me.air>.3)driftTap=floor(clock*8)&1?.1:0},16)})));
  await host.waitForTimeout(9000);
  await guest.evaluate(()=>horn());
  const [h,g]=await Promise.all(pages.map(p=>p.evaluate(()=>({clock,s:cars.map(c=>round(c.s)),net:cars.map(c=>c.netid),live:wifi.live,kicked:window.qaKicked||0,tricks:cars.map(c=>c.tricked),v:round(me.v),state}))));
  ok(h.live&&g.live&&!h.kicked,'still connected '+JSON.stringify([h,g]));
  const drift=Math.max(...h.s.map((v,i)=>Math.abs(v-g.s[i])));
  ok(Math.abs(h.clock-g.clock)<.6&&drift<120,'karts agree, worst '+drift);ok(h.s.filter(v=>v>300).length>=2,'both drove '+h.s);
  // The joining phone rocks a tapped drift, and the host has to count the swings.
  await host.evaluate(()=>{const c=cars.find(c=>c.player&&c!==me);window.qaTop=0;const old=update;update=dt=>{c.x=0;c.air=c.spin=0;c.v=max(c.v,130);old(dt);qaTop=max(qaTop,driftTier(c.drift))}});
  await guest.evaluate(()=>{clearInterval(window.qaDrive);keys={};let from=0;steerInput=()=>from&&floor((performance.now()-from)/330)%2?.25:.85;setTimeout(()=>{from=performance.now();driftTap=0;tapHalf(100)},500)});
  await host.waitForFunction('qaTop===3',null,{timeout:9000}).catch(async()=>{throw Error('host counted turbo level '+await host.evaluate('qaTop'))});
  return errors
 },
 async 'two-device battle'(b,s){
  const {pages,host,guests:[guest],errors}=await room(b,s,2,{game:'battle'});
  // Forty milliseconds each way, like a busy home network.
  for(const p of pages)await p.evaluate(()=>{raceQuality.level=1;window.qaDelay=40});
  await press(guest,'ready');await host.waitForTimeout(200);
  ok(await host.evaluate(()=>wifi.rule[12]===1),'the room opens on Battle');await press(host,'start battle');
  await Promise.all(pages.map(p=>p.waitForFunction("state==='battle'&&battle.phase==='play'",null,{timeout:25000})));
  eq(await guest.evaluate(()=>[me.player,me===battle.karts[1],battle.karts.length]),[2,true,4],'the joining phone drives its own kart');
  // Everyone else stands still, so what happens next is the joining phone's doing.
  await host.evaluate(()=>{window.qaIdle=setInterval(()=>{battle.karts.forEach((c,i)=>{if(!c.player){c.v=c.kx=c.ky=0;c.spin=.2;c.item=null;c.px=i*90;c.py=230}})},16)});
  const from=await guest.evaluate(()=>[me.px,me.py]);
  await guest.evaluate(()=>{auto=true;let n=0;window.qaDrive=setInterval(()=>{n++;keys={ArrowUp:1};steerInput=()=>sin(n/40)*.8},16)});
  await host.waitForTimeout(5000);
  const both=()=>Promise.all(pages.map(p=>p.evaluate(()=>({live:wifi.live,kicked:window.qaKicked||0,long:window.qaLong||0,time:battle.time,at:battle.karts.map(c=>[round(c.px),round(c.py)]),left:battle.karts.map(c=>c.balloons),state}))));
  const [h,g]=await both(),gap=Math.max(...h.at.map((v,i)=>Math.hypot(v[0]-g.at[i][0],v[1]-g.at[i][1])));
  ok(h.live&&g.live&&!h.kicked&&!h.long&&!g.long,'still connected '+JSON.stringify([h,g]));ok(gap<60&&Math.abs(h.time-g.time)<.6,'karts agree, worst '+gap);
  ok(Math.hypot(h.at[1][0]-from[0],h.at[1][1]-from[1])>40,'the host moved the guest kart');
  // Hand the guest a basketball and stand the host's kart in front of it.
  await guest.evaluate(()=>{clearInterval(qaDrive);keys={};steerInput=()=>0});
  await host.evaluate(()=>{const a=battle.karts[1],b=battle.karts[0];a.can=a.hide=b.can=b.hide=0;window.qaPin=setInterval(()=>{a.v=b.v=0;a.px=440;b.px=560;a.py=b.py=820;a.heading=a.velocity=0;a.kx=a.ky=b.kx=b.ky=0;b.immune=0},8);a.item=30;a.charges=1;a.hold=true;a.delay=0});
  await guest.waitForFunction('me.item===30&&abs(me.px-440)<12',null,{timeout:6000});
  await guest.evaluate(()=>battle.fire(me));
  await host.waitForFunction('battle.karts[0].balloons===2',null,{timeout:6000}).catch(async()=>{throw Error('the ball missed: '+JSON.stringify(await both()))});
  await guest.waitForFunction('battle.karts[0].balloons===2&&me.pops===1&&me.item===null',null,{timeout:4000});
  await host.evaluate(()=>clearInterval(qaPin));
  // Sudden death, then the guest wins and both phones see the same table.
  await host.evaluate(()=>{battle.time=149.9});await guest.waitForFunction('battle.sudden',null,{timeout:6000});
  await host.evaluate(()=>{for(const i of [2,3,0]){const c=battle.karts[i];c.balloons=1;c.immune=c.can=c.hide=0;battle.pop(c,battle.karts[1])}});
  await Promise.all(pages.map(p=>p.waitForFunction("battle.phase==='over'&&battle.winner===battle.karts[1]",null,{timeout:6000})));
  await Promise.all(pages.map(p=>p.waitForFunction("state==='lan'&&wifi.results",null,{timeout:15000})));
  await press(host,'next round');await guest.waitForFunction("state==='lan'&&!wifi.results",null,{timeout:6000});
  // The same room races next.
  await host.waitForTimeout(100);
  await host.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));buttons.find(b=>b.y===64&&b.x===362).fn()});
  await guest.waitForFunction('wifi.rule[12]===0',null,{timeout:4000});await press(guest,'ready');await host.waitForTimeout(200);await press(host,'start race');
  await Promise.all(pages.map(p=>p.waitForFunction("state==='race'&&count===0",null,{timeout:25000})));
  return errors
 },
 async 'lights out: flight and hits'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={},alone=()=>{for(const c of cars)if(c!==me){c.s=me.s-500;c.x=60;c.v=0}};
   const clear=(c=8)=>{pick=8;qaGrid(c);ramps.length=0;pads.length=0;attractions.length=0;coins.length=0;shots=[];for(const c of cars)c.immune=c.guard=c.dark=c.dim=c.spin=0};
   // Dead straight across the bends of every circuit, whatever the road does,
   // and off the barrier at the angle it went in.
   let worst=0,bounces=0,off=0,rail=0;
   for(let map=0;map<routes.length;map+=2)for(const lean of [0,.5,-.8]){
    clear(map);alone();const q=lights.throw({...me,player:0,yaw:lean,s:500+map*40,x:10});let from=null,dir=0;q.owner=me;q.life=4;
    for(let i=0;i<340&&q.life>0;i++){
     const a=q.a,p=pos(q.s,q.x);
     if(!from||a!==dir){from=p;dir=a}
     else worst=max(worst,abs((p.x-from.x)*sin(a)-(p.y-from.y)*cos(a)));
     lights.fly(q,1/90);rail=max(rail,abs(q.x));
     if(q.a!==a){const road=tangent(q.s),i0=abs(wrapAngle(a-road)),i1=abs(wrapAngle(q.a-road));bounces++;off=max(off,abs(max(.11,i0)-i1));from=null}
    }
   }
   Object.assign(out,{worst,bounces,off,rail});
   // The item button sends it where the kart points.
   clear();alone();me.v=150;for(let i=0;i<40;i++)update(1/90);me.item=null;me.charges=1;me.hold=true;me.delay=me.rollT=0;use(me);
   const q=shots[0];out.thrown=[shots.length,q.id,round(abs(wrapAngle(q.a-tangent(me.s)-chassisAngle(me)))*100)];
   // It ignores the kart beside the line, then takes the first of two on it.
   clear();alone();const [,wideKart,first,second]=cars;me.x=0;me.s=100;
   const line=lights.throw({...me,player:0,yaw:0});line.owner=me;const at=d=>{const t0={...line};for(let i=0;i<d;i++)lights.fly(t0,1/90);return t0};
   const a1=at(20),a2=at(34),beside=at(10);Object.assign(wideKart,{s:beside.s,x:beside.x+26});Object.assign(first,{s:a1.s,x:a1.x});Object.assign(second,{s:a2.s,x:a2.x});
   const heading=line.a;while(line.life>0)lights.fly(line,1/90);
   out.hit=[!wideKart.dark,first.dark===lights.span,!second.dark,line.a===heading];out.sign=sparks.filter(f=>f.sign&&f.c===first).length;
   // Over a jumping kart, and into a shield.
   clear();const v=cars[1],throwAt=()=>{const q=lights.throw({...me,player:0,yaw:0,s:v.s-40,x:v.x});q.owner=me;for(let i=0;i<20&&q.life>0;i++)lights.fly(q,1/90);return q.life>0};
   v.s=400;v.x=0;v.air=.5;out.jumped=[throwAt(),v.dark];v.air=0;v.immune=3;out.shield=[throwAt(),v.dark];v.immune=0;out.struck=[throwAt(),v.dark];
   // Two and a half seconds dark, half a second back. A second hit restarts it.
   const timing=again=>{clear();alone();let held=0,peak=0,n=0;lights.strike(me,cars[1]);
    while((me.dark||me.dim)&&n<900){update(1/90);n++;if(me.dim>=.999)held=n;peak=max(peak,me.dim);if(again&&n===135)lights.strike(me,cars[1])}
    return [round(held/9)/10,round(n/9)/10,peak]};
   out.once=timing();out.twice=timing(true);
   // Same steering, same speed, light or dark.
   const random=Math.random,drive=dark=>{let k=7;Math.random=()=>(k=(k*16807)%2147483647)/2147483647;clear(8);alone();if(dark)lights.strike(me,cars[1]);
    for(let i=0;i<270;i++){steerInput=()=>sin(i/40);update(1/90)}return [me.s,me.x,me.v,me.heading].map(n=>round(n*1e4))};
   const lit=drive(false),dark=drive(true);steerInput=()=>0;out.same=JSON.stringify(lit)===JSON.stringify(dark);
   // A computer racer lifts for the bends, for as long as it is in the dark.
   const lap=dark=>{let k=7;Math.random=()=>(k=(k*16807)%2147483647)/2147483647;clear(2);const c=cars[1];for(const o of cars)if(o!==c)o.s=-900;c.s=0;c.x=0;c.v=170;c.top=176;let sum=0,n=0,drift=0;
    for(let i=0;i<90*25;i++){c.dark=dark?3:0;c.hold=false;c.boost=0;me.s=c.s-600;me.v=0;update(1/90);if(abs(wrapAngle(tangent(c.s+92)-tangent(c.s+4)))>.4){sum+=c.v;n++}drift+=c.slide?1:0}return [round(sum/n),drift,round(c.s)]};
   out.cpu=[lap(false),lap(true)];Math.random=random;return out
  });
  ok(r.worst<3,'flies straight, '+r.worst.toFixed(2));ok(r.bounces>30,'ricochets '+r.bounces);ok(r.off<.06,'bounce angle, out by '+r.off.toFixed(3));ok(r.rail<=65.01,'stays on the road');
  eq(r.thrown,[1,8,0],'thrown the way the kart points');eq(r.hit,[true,true,true,true],'no homing, first contact only');eq(r.sign,1,'sparks spell it');
  eq(r.jumped,[true,0],'passes under a jump');eq(r.shield,[false,0],'bursts on a shield');eq(r.struck,[false,3],'hits');
  eq(r.once,[2.5,3,1],'dark for 2.5 s, back in .5');eq(r.twice,[4,4.5,1],'a second hit restarts the clock');ok(r.same,'steering and speed unchanged');
  ok(r.cpu[0][1]>0&&r.cpu[1][0]<r.cpu[0][0]*.8&&r.cpu[1][1]===0&&r.cpu[1][2]>r.cpu[0][2]*.8,'computer racer is careful '+JSON.stringify(r.cpu));return errors
 },
 async 'lights out: view and display'(b,s){
  const {page,errors}=await open(b,s,{context:{viewport:{width:1280,height:720}}});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={};pick=8;qaGrid(8);qaStep(1);for(const c of cars)c.immune=0;sparks=[];me.item=16;me.hold=true;me.charges=1;
   const grab=(x=0,y=0,w=canvas.width,h=canvas.height)=>g.getImageData(x,y,w,h).data,lum=(d,i)=>.3*d[i]+.59*d[i+1]+.11*d[i+2];
   const share=(a,b,keep)=>{let p=0,q=0,n=0;for(let i=0;i<a.length;i+=4)if(!keep||keep(i)){p+=lum(a,i);q+=lum(b,i);n++}return [q/p,n]};
   const apart=(a,b,keep)=>{let worst=0,n=0,sum=0;for(let i=0;i<a.length;i+=4)if(keep(i)){const d=abs(a[i]-b[i])+abs(a[i+1]-b[i+1])+abs(a[i+2]-b[i+2]);n++;sum+=d;if(d>12)worst++}return [n,worst,sum/n]};
   const real=t,still=()=>{t=real};
   // Which pixels the display covers completely: the same over black and white.
   const pane=col=>{still();g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle=col;g.fillRect(0,0,canvas.width,canvas.height);g.restore();buttons=[];hud();return grab()};
   renderRace();const frame=dim=>{still();me.dim=dim;me.dark=0;buttons=[];renderRace();return grab()},bare=dim=>{still();me.dim=dim;const old=hud;hud=()=>{};renderRace();hud=old;return grab()};
   const black=pane('#000'),whitePane=pane('#fff'),solid=i=>abs(black[i]-whitePane[i])+abs(black[i+1]-whitePane[i+1])+abs(black[i+2]-whitePane[i+2])<3;
   const A=bare(0),B=bare(1),W=canvas.width,H=canvas.height;out.size=[W,H];
   out.view=share(A,B)[0];out.edge=share(A,B,i=>{const y=floor(i/4/W);return y<H*.3})[0];out.road=share(A,B,i=>{const y=floor(i/4/W),x=i/4%W;return y>H*.6&&y<H*.8&&x>W*.4&&x<W*.6})[0];
   out.half=share(A,bare(.5))[0];
   const C=frame(0),D=frame(1);out.hud=apart(C,D,solid);
   // The two hits in a row look like one.
   me.dim=0;lights.strike(me,cars[1]);lights.strike(me,cars[1]);sparks=[];for(let i=0;i<40;i++)lights.step(me,1/90);out.stack=me.dim;
   // Paused in the dark: every panel and label is as bright as ever.
   const stop=dim=>{still();me.dim=dim;me.dark=dim*2;state='pause';frozenState='';buttons=[];renderRace();const d=grab(),rects=buttons.map(b=>[b.x,b.y,b.w,b.h]);state='race';return [d,rects]};
   const [E,rects]=stop(0),[F]=stop(1),k=canvas.height/360,side=(canvas.width/k-640)/2,w=canvas.width;out.rects=rects.length;
   out.pause=apart(E,F,i=>{const x=i/4%w/k-side,y=floor(i/4/w)/k;return rects.some(r=>r[0]>126&&r[0]+r[2]<514&&x>r[0]+7&&x<r[0]+r[2]-7&&y>r[1]+5&&y<r[1]+r[3]-5)});
   me.dark=me.dim=0;return out
  });
  ok(r.view<.19&&r.view>.08,'view '+r.view);ok(r.edge<.115,'surroundings at a tenth, '+r.edge);ok(r.road<.42,'headlight pool '+r.road);ok(r.half>.45&&r.half<.65,'fades evenly '+r.half);
  ok(r.hud[0]>r.size[0]*r.size[1]*.02,'display found '+r.hud);ok(r.hud[1]<r.hud[0]*.002,'display stays bright '+r.hud);eq(r.stack,1,'no darker the second time');
  ok(r.rects>2&&r.pause[1]<r.pause[0]*.01,'pause menu stays bright '+JSON.stringify([r.rects,r.pause]));return errors
 },
 async 'lights out: split screen'(b,s){
  const {page,errors}=await open(b,s,{context:{viewport:{width:1280,height:720}}});await park(page);await page.evaluate(sim);
  for(const n of [2,4]){
   const r=await page.evaluate(n=>{
    const ids=[3,4,5,6].slice(0,n);split.changed(...ids);split.open();for(const id of ids){split.event(id,1,0,0,0,0);split.event(id,0,0,0,0,0)}
    gameMode='quick';choose(8);start();renderScale(2);for(let i=0;i<360;i++)update(1/90);sparks=[];
    const W=canvas.width,H=canvas.height,cols=n>2?2:n===2&&W>0?1:1,real=t,shot=()=>{t=real;buttons=[];split.draw();return g.getImageData(0,0,W,H).data};
    for(const c of cars)c.dark=c.dim=0;const a=shot();cars[1].dim=1;const b=shot();cars[1].dim=0;
    // Compare on a coarse grid, then ask which quarter or half went dark.
    const cell=(x,y)=>{let p=0,q=0;for(let j=0;j<H/12-1;j+=2)for(let i=0;i<W/16-1;i+=2){const k=(floor(y*H/12)+j)*W*4+(floor(x*W/16)+i)*4;p+=a[k]+a[k+1]+a[k+2];q+=b[k]+b[k+1]+b[k+2]}return q/(p+1)};
    const grid=[];for(let y=0;y<12;y++){const row=[];for(let x=0;x<16;x++)row.push(round(cell(x,y)*100));grid.push(row)}
    split.changed();return {grid}
   },n);
   const all=r.grid.flat(),same=all.filter(v=>v>97&&v<103).length,dark=all.filter(v=>v<45).length;
   ok(same>=(n===2?90:140),n+' players: the others see everything '+same);ok(dark>=(n===2?55:26),n+' players: the hit view is dark '+dark);
   // Every dark patch belongs to one view.
   const spots=r.grid.flatMap((row,y)=>row.map((v,x)=>v<80?[x>7?1:0,y>5?1:0].join(''):'')).filter(Boolean);
   ok(new Set(n===2?spots.map(v=>v[0]):spots).size===1||n===2&&new Set(spots.map(v=>v[1])).size===1,n+' players: only one view '+[...new Set(spots)]);
   await page.reload();await page.waitForFunction('window.kartReady',null,{timeout:60000});await park(page);await page.evaluate(sim)
  }
  return errors
 },
 async 'lights out: over Wi-Fi'(b,s){
  const {pages,host,guests:[guest],errors}=await room(b,s,2);
  await guest.evaluate(()=>{pick=8});await press(guest,'ready');await host.waitForTimeout(200);await press(host,'start race');
  await Promise.all(pages.map(p=>p.waitForFunction("state==='race'&&count===0",null,{timeout:25000})));
  // The host's kart hits the guest: the guest's phone goes dark, nobody else's.
  await host.evaluate(()=>{window.qaRing=0;const o=impactSound;impactSound=(...a)=>{window.qaRing++;return o(...a)};const c=cars.find(c=>c.player&&c!==me);c.immune=c.guard=0;lights.strike(c,me)});
  await guest.waitForFunction('me.dim>.95',null,{timeout:3000});
  eq(await host.evaluate(()=>me.dim||0),0,'only the racer who was hit');ok(await guest.evaluate(()=>me.v>=0&&!me.spin),'keeps driving');
  await guest.waitForFunction('!me.dark&&!me.dim',null,{timeout:6000});
  // A guest throws one of their own. The host runs it and both phones see it bounce.
  await guest.evaluate(()=>{window.qaTinks=0;window.qaSeen=[];const o=lights.tink;setInterval(()=>{for(const q of shots)if(q.id===8)window.qaSeen.push([q.uid,q.x])},15)});
  await host.evaluate(()=>{const c=cars.find(c=>c.player&&c!==me);c.item=8;c.charges=1;c.hold=true;c.rollT=c.delay=0;c.spin=0;for(const o of cars)if(o!==c)o.air=9;c.immune=0;use(c);const q=shots.find(q=>q.id===8);q.a=tangent(q.s)+.6;window.qaShot=q});
  await guest.waitForFunction('window.qaSeen.length>8',null,{timeout:9000});await host.evaluate(()=>{for(const o of cars)o.air=0});
  await host.evaluate(()=>{const q=window.qaShot;q.life=0;me.immune=me.guard=me.spin=0;lights.strike(me,cars.find(c=>c.player&&c!==me))});
  await host.waitForFunction('me.dim>.95',null,{timeout:2000});eq(await guest.evaluate(()=>me.dim||0),0,'the thrower sees fine');
  return errors
 },
 async 'bud attack: chase and pounce'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={},random=Math.random;let k=7;
   const clear=c=>{k=7;Math.random=()=>(k=(k*16807)%2147483647)/2147483647;pick=0;qaGrid(c);ramps.length=0;pads.length=0;attractions.length=0;coins.length=0;shots=[];sparks=[];for(const c of cars)c.immune=c.guard=c.dark=c.spin=c.clawed=c.air=0;for(const c of cars)if(c!==me){c.s=-900;c.x=60;c.v=0}};
   // The same throw at a weaving kart, once with Lu's footy and once with Bud.
   const chase=(id,map,from,dt,setup)=>{
    clear(map);me.s=from;me.x=-30;const v=cars[3],path=[];v.s=from+150;v.x=20;v.v=150;setup&&setup(v);
    me.item=id;me.hold=true;me.charges=1;me.delay=me.rollT=0;use(me);let hitAt=null,last=null;
    for(let i=0;i<4.6/dt&&shots.length;i++){
     v.s+=v.v*dt;v.x=30*sin(i*dt*2.2);const q=shots[0],was=[q.dip,bud.frame({...q,id:0}),bud.height(q)];advanceShots(dt);path.push(round(q.s*100),round(q.x*100));last=[gap(v.s,q.s),was];
     if(q.life<=0&&v.spin){hitAt=[round(v.spinTime*1000),round(v.v*10),round(v.immune*1000),v.struck];break}
     shots=shots.filter(q=>q.life>0)
    }
    return {path:JSON.stringify(path),hitAt,last,v}
   };
   let same=0,hits=0,n=0;const poses=new Set(),gaps=[],bends=[];
   for(let map=0;map<routes.length;map++)for(const from of [300,1100,1900]){
    const a=chase(6,map,from,1/90),b=chase(0,map,from,1/90);n++;same+=a.path===b.path&&JSON.stringify(a.hitAt&&a.hitAt.slice(0,3))===JSON.stringify(b.hitAt&&b.hitAt.slice(0,3));
    if(b.hitAt){hits++;poses.add(b.last[1][1]);gaps.push(b.last[0],b.last[1][2])}
    bends.push(abs(wrapAngle(tangent(from+500)-tangent(from))))
   }
   out.tried=[n,same,hits];out.bends=max(...bends);out.poses=[...poses].sort();out.gap=[min(...gaps.filter((v,i)=>i%2===0)),max(...gaps.filter((v,i)=>i%2===0))];out.height=[min(...gaps.filter((v,i)=>i%2)),max(...gaps.filter((v,i)=>i%2))];
   // Shields and jumps beat him exactly as they beat the ball.
   const dodge=(id,f)=>{const r=chase(id,8,300,1/90,f);return [r.v.spin||0,r.v.clawed||0,shots.length]};
   out.shield=[dodge(6,v=>v.immune=9),dodge(0,v=>v.immune=9)];out.jump=[dodge(6,v=>v.air=9),dodge(0,v=>v.air=9)];
   // Nobody ahead: four seconds down the road, then gone.
   clear(8);me.s=200;me.item=0;me.hold=true;me.charges=1;me.delay=me.rollT=0;use(me);let time=0;for(;shots.length&&time<9;time+=1/90){advanceShots(1/90);shots=shots.filter(q=>q.life>0)}out.alone=round(time*10)/10;
   // His paws land one stride apart at any frame rate.
   out.steps=[1/30,1/60,1/90].map(dt=>{clear(8);me.s=200;me.item=0;me.hold=true;me.charges=1;me.delay=me.rollT=0;use(me);sparks=[];const q=shots[0];for(let i=0;i<1.6/dt;i++)advanceShots(dt);const at=sparks.filter(f=>f.print).map(f=>f.s);return round((max(...at)-min(...at))/(at.length/4)*10)/10});out.stride=bud.stride;
   // The warning: one beep, and a plate for the racer in his sights.
   out.warn=[6,0].map(id=>{clear(8);const c=cars[3];me.s=600;me.x=0;me.v=120;c.s=480;c.x=0;c.item=id;c.hold=true;c.charges=1;c.delay=0;const play=playTake,plate=incoming;let beeps=0,plates=new Set();playTake=(i,...a)=>{if(i===139)beeps++;return play(i,...a)};incoming=(i,a)=>{plates.add(i);out.arrow=abs(a)>2.4};
    use(c);const q=shots[0];for(let i=0;i<30;i++){advanceShots(1/90);buttons=[];bud.warn()}playTake=play;incoming=plate;return [q.prey===me,beeps,[...plates].join()]});
   Math.random=random;
   // Name, words and picture, and nothing left of the old special.
   out.words=[special(0),powers[0][0],/Bud/.test(powers[0][1]),img.gear0===img.budFace,!JSON.stringify(powers).includes('OVERDRIVE')];
   // Every heading and pose is painted, and none is cut off by its cell.
   const c=surface(420,300).getContext('2d'),bad=[];out.cells=0;
   for(let h=0;h<12;h++)for(let f=0;f<17;f++){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,420,300);bud.cat(c,210,200,6,[0,9,19,30,43,58,75,92,112,134,157,180][h]*Math.PI/180*(f%2?1:-1),f);const d=c.getImageData(0,0,420,300).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>128)n++;out.cells++;if(n<2200)bad.push([h,f,n])}
   out.bad=bad;return out
  });
  ok(r.tried[0]===r.tried[1]&&r.tried[2]>r.tried[0]*.9,'same chase and same hit as the footy '+r.tried);ok(r.bends>1.2,'round real bends '+r.bends);
  ok(r.poses.every(f=>f===12||f===13),'he is mid-pounce when it counts '+r.poses);ok(r.gap[0]>-1&&r.gap[1]<12&&r.height[0]>2,'pounce reaches the kart '+r.gap+' at height '+r.height);
  eq(r.shield[0],r.shield[1],'shield');eq(r.shield[1],[0,0,0],'shield holds');eq(r.jump[0],r.jump[1],'jump');eq(r.jump[1],[0,0,0],'jump clears him');ok(Math.abs(r.alone-4)<.1,'runs four seconds '+r.alone);
  ok(r.steps.every(v=>Math.abs(v-r.stride)<r.stride*.12),'paws land a stride apart '+r.steps+' / '+r.stride);eq(r.warn,[[true,1,'6'],[true,1,'0']],'same warning for both');ok(r.arrow,'arrow points back');
  eq(r.words,[0,'BUD ATTACK',true,true,true],'name and icon');eq([r.cells,r.bad],[204,[]],'every pose painted');return errors
 },
 async 'bud attack: over Wi-Fi'(b,s){
  const {pages,host,guests,errors}=await room(b,s,3);
  await guests[0].evaluate(()=>{pick=0});for(const g of guests)await press(g,'ready');await host.waitForTimeout(200);await press(host,'start race');
  await Promise.all(pages.map(p=>p.waitForFunction("state==='race'&&count===0",null,{timeout:25000})));
  for(const p of pages)await p.evaluate(()=>{window.qaSeen=[];window.qaHit=[];let was=new Set();setInterval(()=>{for(const q of shots)if(q.id===0&&q.prey)qaSeen.push(cars.indexOf(q.prey));cars.forEach((c,i)=>{if(c.clawed>0&&!was.has(i)){was.add(i);qaHit.push(i)}})},12)});
  // The first guest sends Bud after the second. The rest are parked well clear.
  const plan=await host.evaluate(()=>{const [a,v]=cars.filter(c=>c.player&&c!==me);const park=()=>{for(const c of cars)if(c!==a&&c!==v){c.s=a.s-300;c.v=0;c.hold=false}v.immune=v.guard=v.air=0;if(!v.spin){v.s=a.s+260;v.x=10}};park();window.qaHold=setInterval(park,8);a.immune=9;a.item=0;a.charges=1;a.hold=true;a.rollT=a.delay=a.spin=0;use(a);return [cars.indexOf(a),cars.indexOf(v)]});
  await Promise.all(pages.map(p=>p.waitForFunction('qaHit.length>0',null,{timeout:12000})));await host.evaluate(()=>clearInterval(window.qaHold));
  for(const [i,p] of pages.entries()){
   const r=await p.evaluate(()=>[[...new Set(qaSeen)],qaHit]);
   eq(r,[[plan[1]],[plan[1]]],'device '+i+' sees the same target and the same hit')
  }
  ok(await guests[1].evaluate(()=>me.run.notice.includes('BUD ATTACK')),'the racer is told who hit them');return errors
 },
 async 'kart numbers'(b,s){
  // What is really painted on every kart, front and back, at every age the story shows.
  const {page,errors}=await open(b,s,{context:small});await park(page);
  const read=await page.evaluate(()=>{
   const out={},seen={},sides=new Set,P=CanvasRenderingContext2D.prototype,write=P.fillText;let who=-1;
   P.fillText=function(t,...a){if(who>=0&&/^\d\d?$/.test(t)){(seen[who]??=new Set).add(+t);sides.add(t.length>1&&t[0]==='0'?'back':t.length<2?'front':'')}return write.call(this,t,...a)};
   const keep=[story,campaign,stage,pick];pick=1;
   for(const [st,ca,sg] of [[false,0,0],[true,0,0],[true,0,14],[true,1,0],[true,1,8],[true,1,14],[true,2,14]]){story=st;campaign=ca;stage=sg;if(ca===0&&st)pick=6;else if(ca===2)pick=16;else pick=1;
    for(who=0;who<17;who++)for(const heading of [0,4,8,12]){paintedFrames.clear();showroomFrames.clear();paintedKart(who,heading,0,heading===4)}}
   // The big karts on the title screen are drawn separately.
   out.title=[];for(const id of [6,1]){who=99;delete seen[99];coverCars.clear();coverCar(id);out.title.push([...seen[99]??[]])}delete seen[99];
   P.fillText=write;[story,campaign,stage,pick]=keep;
   out.karts=Object.values(seen).map(v=>[...v]);out.ends=sides.has('front')&&sides.has('back');return out
  }),{karts:r,title,ends}=read;
  eq(ends,true,'both ends of the kart were read');eq(title,[[7],[12]],'the title screen karts');eq(r.length,17,'every kart carries a number');eq(r.filter(v=>v.length!==1),[],'one number each, whatever their age');
  eq([r[6],r[1],r[16],r[11],r[4]],[[7],[12],[5],[2],[17]],'Lu, Harry, Bessica, Archie and Grandma');
  eq(new Set(r.flat()).size,17,'no two of the family share one');return errors
 },
 async 'rocket boosters'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={};pick=11;qaGrid(8);qaStep(1);const ground=()=>{buttons=[];renderRace()};ground();
   out.off=boosters.on(me);me.item=null;me.charges=1;me.hold=true;me.delay=me.rollT=0;me.immune=0;use(me);out.on=boosters.on(me);
   let calls=0;const cue=raceCue;raceCue=(n,...a)=>{if(n==='burnout')calls++;return cue(n,...a)};
   for(let i=0;i<90*4;i++){update(1/90);if(i%30===0)ground()}out.after=[boosters.on(me),calls];raceCue=cue;
   // Painted at every heading, both sides, without a gap in the sheet.
   out.sheet=[img.rocket.naturalWidth||img.rocket.width,img.rocket.naturalHeight||img.rocket.height];const c=surface(216,160).getContext('2d'),empty=[];
   for(let i=0;i<48;i++){c.clearRect(0,0,216,160);c.drawImage(img.rocket,i%8*216,floor(i/8)*160,216,160,0,0,216,160);const d=c.getImageData(0,0,216,160).data;let n=0,edge=0;for(let k=3;k<d.length;k+=4)if(d[k]>128){n++;const x=(k-3)/4%216,y=floor((k-3)/4/216);if(!x||!y||x===215||y===159)edge++}if(n<1500||edge)empty.push([i,n,edge])}
   out.empty=empty;return out
  });
  eq([r.off,r.on],[false,true],'they come with the special');eq(r.after,[false,1],'burn out once');eq(r.sheet,[1728,960],'sheet');eq(r.empty,[],'every heading is painted');return errors
 },
 async 'eight-device battle'(b,s){
  const {pages,host,guests,errors}=await room(b,s,8,{game:'battle'});
  for(const p of pages)await p.evaluate(()=>{raceQuality.level=1});
  for(const g of guests)await press(g,'ready');await host.waitForTimeout(300);await press(host,'start battle');
  await Promise.all(pages.map(p=>p.waitForFunction("state==='battle'&&battle.phase==='play'",null,{timeout:40000})));
  eq(await Promise.all(pages.map(p=>p.evaluate(()=>me.player))),[1,2,3,4,5,6,7,8],'one kart each');
  await Promise.all(pages.map(p=>p.evaluate(()=>{auto=true;let n=Math.random()*200;setInterval(()=>{if(!battle.playing)return;n++;keys={ArrowUp:1};steerInput=()=>sin(n/30);if(me.item!==null&&me.rollT<=0&&Math.random()<.03)battle.fire(me)},30)})));
  await host.waitForTimeout(9000);
  const seen=await Promise.all(pages.map(p=>p.evaluate(()=>({live:wifi.live,kicked:window.qaKicked||0,long:window.qaLong||0,time:battle.time,at:battle.karts.map(c=>[c.px,c.py]),left:battle.karts.map(c=>c.balloons).join('')}))));
  ok(seen.every(v=>v.live&&!v.kicked&&!v.long),'all connected '+JSON.stringify(seen.map(v=>[v.live,v.kicked,v.long])));
  const far=seen.slice(1).map(v=>Math.max(...v.at.map((q,i)=>Math.hypot(q[0]-seen[0].at[i][0],q[1]-seen[0].at[i][1]))));
  ok(Math.max(...far)<140,'karts agree, worst '+far.map(Math.round));
  // One phone drops out: its balloons go, the battle carries on.
  await guests[2].evaluate(()=>wifi.exit());await host.waitForFunction('battle.karts[3].balloons===0',null,{timeout:6000});
  ok(await guests[0].evaluate(()=>wifi.live&&state==='battle'),'the others play on');
  await host.evaluate(()=>{for(const i of [0,1,2,4,5,6]){const c=battle.karts[i];if(c.balloons>0){c.balloons=1;c.immune=c.can=c.hide=0;battle.pop(c,battle.karts[7])}}});
  await Promise.all(pages.filter(p=>p!==guests[2]).map(p=>p.waitForFunction("state==='lan'&&wifi.results",null,{timeout:20000})));
  return errors
 }
};
(async()=>{
 const server=await serve();let failed=0;
 const names=Object.keys(checks).filter(n=>!only||n.match(only)).filter((_,i)=>i%parts===part);
 const work=async i=>{for(let k=i;k<names.length;k+=4){
  // Its own browser, closed at once, so a finished or crashed check frees its memory.
  const n=names[k],from=Date.now(),browser=await chromium.launch();
  try{const errors=await checks[n](browser,server);if(errors.length)throw Error('page errors: '+errors.slice(0,3).join(' | '));console.log('PASS',n,((Date.now()-from)/1e3).toFixed(1)+'s')}
  catch(e){failed++;console.log('FAIL',n,'\n    ',String(e.message).slice(0,600))}
  await browser.close().catch(()=>{});
 }};
 await Promise.all([0,1,2,3].map(work));
 server.close();console.log(failed?failed+' FAILED':'ALL '+names.length+' PASSED');process.exit(failed?1:0)
})();
