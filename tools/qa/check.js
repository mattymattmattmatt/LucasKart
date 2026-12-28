// Automated regression suite. Each check opens its own page.
// usage: node tools/qa/check.js [name filter]
const {serve,open,pilot,chromium}=require('./lib');
const only=process.argv[2];
const phone={viewport:{width:844,height:390},hasTouch:true,isMobile:true};
const small={viewport:{width:640,height:360}};
const eq=(a,b,why)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(`${why}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`)};
const ok=(v,why)=>{if(!v)throw Error(why)};
// Take over the frame loop, so simulated time is exact.
const park=page=>page.evaluate(()=>new Promise(r=>{const raf=requestAnimationFrame;window.qaRaf=raf.bind(window);requestAnimationFrame=()=>0;setTimeout(r,80)}));
const sim=`window.qaGrid=(c=7)=>{story=false;choose(c);start();auto=false;for(let i=1;i<cars.length;i++){cars[i].x=60;cars[i].top=1}count=0;clock=6;keys={ArrowUp:1}};
 window.qaStep=s=>{for(let i=0;i<Math.round(s*90);i++)update(1/90)}`;

const checks={
 async 'driving rules'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   const out={};
   // Turbo tiers by charge time on a clean road.
   const release=charge=>{qaGrid();me.v=150;me.x=0;me.slide=1;me.shifted=true;me.drift=charge;keys={ArrowUp:1};update(1/90);return round(me.boost*100)/100};
   out.tiers=[.5,.9,1.6,2.38].map(release);
   qaGrid();me.v=150;let tm=0;const at=[];steerInput=()=>1;keys={ArrowUp:1,ShiftLeft:1};
   while(at.length<3&&tm<6){const a=driftTier(me.drift);me.x=0;me.v=150;update(1/90);tm+=1/90;if(driftTier(me.drift)>a)at.push(round(tm*100)/100)}
   out.charge=at;steerInput=()=>0;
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
  ok(r.charge.length===3&&r.charge[0]>.5&&r.charge[0]<.7&&r.charge[1]>1.4&&r.charge[1]<1.7&&r.charge[2]>2.4&&r.charge[2]<2.7,'drift charge times '+r.charge);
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
 async 'keyboard race to results'(b,s){
  const {page,errors}=await open(b,s,{context:small});await page.evaluate(pilot);await park(page);
  const r=await page.evaluate(()=>{
   story=false;choose(0);start();auto=false;let n=0,roll=0;
   while(state==='race'&&n++<90*300){qaPilot(1);update(1/90);if(finT)roll+=1/90}
   renderScale(2);buttons=[];renderRace();
   return {state,finishPlace,roll,done:cars.filter(c=>c.projected>0).length,buttons:buttons.length,saved:+localStorage['lucaskart.road.v2.1'],clock}
  });
  eq(r.state,'end','state');ok(r.roll>4&&r.roll<5.2,'roll on '+r.roll);eq([r.done,r.buttons],[8,3],'results');ok(abs(r.saved-r.clock)<.001,'best saved');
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
 async 'split screen'(b,s){
  const {page,errors}=await open(b,s,{context:small});await park(page);await page.evaluate(sim);
  const r=await page.evaluate(()=>{
   split.changed(3,4);split.open();
   split.event(3,1,0,0,0,0);split.event(3,0,0,0,0,0);split.event(4,1,0,0,0,0);split.event(4,0,0,0,0,0);
   const locked=state;choose(8);start();renderScale(raceQuality.scale());split.draw();
   let n=0;const out={locked,horn:0};
   while(state==='race'&&n<90*330){
    for(let i=0;i<2;i++){
     const c=cars[i],e=wrapAngle(tangent(c.s+62)-c.heading)*2.3+clamp(-c.x*.02,-.5,.5);
     split.event(3+i,1|(c.air>.4&&floor(clock*9)&1?32:0),clamp(e,-1,1),0,0,0)
    }
    update(1/90);if(++n%600===0){buttons=[];split.draw()}
   }
   renderScale(2);buttons=[];split.overlay();
   return {...out,state,laps:[cars[0].lap,cars[1].lap],tricks:cars[0].run.stats.tricks+cars[1].run.stats.tricks,wide}
  });
  eq([r.locked,r.state],['courses','end'],'flow');eq(r.laps,[3,3],'laps');ok(r.tricks>0,'pad tricks');eq(r.wide,0,'split stays 16:9');return errors
 },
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
  // Stand-in for the Android bridge: same calls, joined by a BroadcastChannel.
  const init=()=>{
   const ch=new BroadcastChannel('kart');let q=[],host=false,open=false;
   const put=(id,m)=>q.push(id+':'+m+'\n');
   ch.onmessage=({data:[to,m]})=>{if(!open)return;if(to==='host'&&host)put(1,m);if(to==='guest'&&!host)put(0,m)};
   window.KartLan={invite:'',open(d){open=true;host=!d;if(host)put(0,'!room 192.168.1.20 4321');else{ch.postMessage(['host','!in']);put(0,'!joined 1')}return true},
    close(){open=false;q=[]},lock(){},kick(){window.qaKicked=(window.qaKicked||0)+1},send(id,m){ch.postMessage([host?'guest':'host',m])},drain(){const v=q.join('');q=[];return v}}
  };
  const ctx=await b.newContext(small),errors=[],pages=[];
  for(let i=0;i<2;i++){const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(init);await p.goto(`http://127.0.0.1:${s.address().port}/index.html?road=${i?'gpu':'classic'}`);await p.waitForFunction('window.kartReady',null,{timeout:60000});await p.evaluate(pilot);pages.push(p)}
  const [host,guest]=pages;
  const press=(p,re,n=0)=>p.evaluate(async({re,n})=>{
   for(let k=0;k<60;k++){
    const old=enamelButton;const seen=[];enamelButton=(x,y,w,h,l,c)=>{seen.push([l,buttons[buttons.length-1]]);return old(x,y,w,h,l,c)};
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));enamelButton=old;
    const hit=seen.filter(([l])=>new RegExp(re,'i').test(l))[n];if(hit){hit[1].fn();return true}
    await new Promise(r=>setTimeout(r,50))
   }
   throw Error('no button '+re+' on '+state)
  },{re,n});
  await host.evaluate(()=>wifi.open());await guest.evaluate(()=>wifi.open());
  await press(host,'host|create|open');await host.waitForTimeout(200);
  await guest.evaluate(()=>{for(const d of '0204321')wifi.key('Digit'+d)});
  await press(guest,'join');await guest.waitForTimeout(100);
  await guest.evaluate(()=>{for(const d of '0204321')wifi.key('Digit'+d);wifi.key('Enter')});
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
  return errors
 }
};
(async()=>{
 const server=await serve(),browser=await chromium.launch();let failed=0;
 const names=Object.keys(checks).filter(n=>!only||n.match(only));
 const work=async i=>{for(let k=i;k<names.length;k+=4){
  const n=names[k],from=Date.now();
  try{const errors=await checks[n](browser,server);if(errors.length)throw Error('page errors: '+errors.slice(0,3).join(' | '));console.log('PASS',n,((Date.now()-from)/1e3).toFixed(1)+'s')}
  catch(e){failed++;console.log('FAIL',n,'\n    ',String(e.message).slice(0,600))}
 }};
 await Promise.all([0,1,2,3].map(work));
 await browser.close();server.close();console.log(failed?failed+' FAILED':'ALL '+names.length+' PASSED');process.exit(failed?1:0)
})();
