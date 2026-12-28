// Records the family's time-trial ghosts with the real driving model and
// writes them into index.html between the GHOSTS markers.
// usage: node tools/qa/ghosts.js [--dry]
const {serve,open,chromium,root}=require('./lib'),fs=require('fs'),path=require('path');
const dry=process.argv.includes('--dry');
// A tidy family driver: clean lines, every pad and jump, drifts only the long
// bends, and saves the turbos for straights. Beatable with a good drift line.
const drive=`(()=>{
 let shift=0;
 window.ghostDrive=()=>{
  const v=max(60,me.v),near=tangent(me.s+18+v*.22),bend=wrapAngle(tangent(me.s+120)-tangent(me.s+16));
  let want=clamp(bend*30,-26,26),close=200;
  for(const p of [...pads,...ramps]){const d=gap(p.s,me.s);if(d>4&&d<close&&abs(p.x-me.x)<d*.42){close=d;want=p.x}}
  if(close>150)for(const o of coins){const d=gap(o.s,me.s);if(!o.taken&&d>8&&d<120&&abs(o.x-me.x)<d*.3){want=o.x;break}}
  const e=wrapAngle(tangent(me.s+min(70,24+v*.24))-me.heading)*2.35+clamp((want-me.x)*.021,-.5,.5);
  const long=abs(wrapAngle(tangent(me.s+210)-tangent(me.s+12)));
  if(me.slide){if(Math.sign(e)!==me.slide&&abs(e)>.25||long<.3||me.drift>1.66)shift=0}
  else shift=!me.air&&me.v>120&&long>1.02&&abs(e)>.3?1:0;
  window.qaSteer=clamp(e,-1,1);
  keys={ArrowUp:1};if(shift)keys.ShiftLeft=1;
  const flat=abs(wrapAngle(tangent(me.s+260)-tangent(me.s)));
  if(me.hold&&me.delay<=0&&!me.boost&&!me.air&&flat<.42&&clock>2.5&&me.lap>=3-me.charges)use(me)
 };
 steerInput=()=>window.qaSteer||0;
})()`;
(async()=>{
 const server=await serve(),browser=await chromium.launch(),out=[];
 const count=+process.env.LK_COURSES||17,lists=[[],[],[],[]];for(let i=0;i<count;i++)lists[i%4].push(i);
 const errors=[];
 await Promise.all(lists.map(async list=>{
  const p=await open(browser,server,{context:{viewport:{width:640,height:360}},query:'?road=classic'});errors.push(p.errors);
  await p.page.evaluate(drive);
  for(const c of list){
   const r=await p.page.evaluate(c=>{
    if(!routes[c])return null;
    requestAnimationFrame=()=>0;story=false;gameMode='trial';pick=(c*5+2)%16;course=c;preparing=-1;familyGhosts.length=0;localStorage.removeItem('lucaskart.road.v2.ghost.'+(c+1));
    start();auto=false;let guard=0;
    while(state==='race'&&guard++<90*200&&!me.done){if(count<=1.4)keys.ArrowUp=1;if(count<=0)ghostDrive();update(1/90)}
    if(!me.done)return {c,fail:true,s:me.s};
    const l=trials.line;l.push([me.s,me.x,0,false,false]);
    return {c,id:pick,t:Math.round(me.finishTime*100)/100,d:ghostCode.pack(l),off:me.run.stats.off,drifts:me.run.stats.drifts,coins:me.run.total,left:me.charges,name:routes[c].name}
   },c);
   if(r)out.push(r)
  }
 }));
 await browser.close();server.close();
 out.sort((a,b)=>a.c-b.c);
 for(const r of out)console.log(String(r.c+1).padStart(2),(r.name||'').padEnd(17),r.fail?'FAILED at '+r.s:r.t.toFixed(2),r.fail?'':`off ${r.off.toFixed(1)}s  drifts ${r.drifts}  coins ${r.coins}  turbos left ${r.left}  ${r.d.length} bytes`);
 const bad=errors.flat();if(bad.length)console.log('ERRORS',bad.slice(0,5));
 if(bad.length||out.some(r=>r.fail))process.exit(1);
 if(dry)return;
 const file=path.join(root,'index.html'),html=fs.readFileSync(file,'utf8');
 const block='/*GHOSTS*/const familyGhosts=[\n'+out.map(r=>` {id:${r.id},t:${r.t},d:'${r.d}'}`).join(',\n')+'\n];/*END GHOSTS*/';
 const next=html.replace(/\/\*GHOSTS\*\/[\s\S]*?\/\*END GHOSTS\*\//,()=>block);
 fs.writeFileSync(file,next);console.log('written',block.length,'bytes')
})().catch(e=>{console.error(e);process.exit(1)});
