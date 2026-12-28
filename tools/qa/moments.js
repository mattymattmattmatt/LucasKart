// Stages the hard-to-catch moments of a race and saves a screenshot of each.
// usage: node tools/qa/moments.js <outdir> [name filter]
const {serve,open,pilot,chromium}=require('./lib'),fs=require('fs');
const out=process.argv[2]||'.',only=process.argv[3];
const phone={viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true};
const desk={viewport:{width:1280,height:720}};
// Each step runs with the game loop parked, so the frame is exact.
const run=(s,skill=0)=>`for(let i=0;i<${s}*90&&state==='race';i++){qaPilot(${skill});update(1/90)}`;
const go=c=>`story=false;choose(${c});start();auto=false;raceQuality.level=2;`;
const moments={
 countdown:[desk,go(7)+'count=2.86;'],
 countPhone:[phone,go(5)+'touch=true;auto=true;count=1.9;'],
 ultra:[desk,go(1)+run(9)+'me.x=0;me.boost=0;me.slide=1;me.wheel=.9;me.drift=2.39;me.run.noticeLeft=0;'],
 superCall:[desk,go(4)+run(12)+"me.drift=me.slide=0;me.boost=1.2;say('SUPER TURBO!');me.run.noticeLeft=1.3;"],
 trick:[desk,go(7)+run(12)+'me.air=.5;me.boost=1;me.slide=me.drift=0;me.tricked=true;me.trickLen=.46;me.trick=.24;me.trickDir=1;me.run.noticeLeft=0;'],
 rouletteSpin:[desk,go(0)+run(14)+'me.hold=true;me.item=6;me.charges=1;me.rollT=.42;me.run.noticeLeft=0;'],
 itemPhone:[phone,go(7)+run(16)+"touch=true;auto=true;padMode=false;me.hold=true;me.item=16;me.charges=2;me.rollT=0;me.run.noticeLeft=0;"],
 mirror:[desk,go(8)+run(20)+'keys.KeyC=1;me.boost=0;me.run.noticeLeft=0;'],
 slip:[desk,go(13)+run(10)+'me.draft=.8;me.boost=0;cars[1].s=me.s+34;cars[1].x=me.x+3;me.run.noticeLeft=0;'],
 offroad:[desk,go(12)+run(10)+'me.x=70;me.v=120;me.boost=0;me.run.noticeLeft=0;'],
 wet:[desk,go(0)+run(32)],
 finish:[desk,go(7)+'finSkip=false;'+run(300)+'']
};
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=await serve(),browser=await chromium.launch(),bad=[];
 const names=Object.keys(moments).filter(n=>!only||n.match(only));
 const work=async list=>{for(const n of list){
  const [context,code]=moments[n],{page,errors,ctx}=await open(browser,server,{context});
  await page.evaluate(pilot);
  await page.evaluate(({code,n})=>{
   const raf=requestAnimationFrame;let next;
   requestAnimationFrame=f=>{next=f;return 0};
   window.qaDraw=()=>new Promise(r=>raf(()=>{t+=.016;renderScale(state==="race"?raceQuality.scale():menuScale(),state==="race"?raceSides():0);buttons=[];renderRace();raf(r)}));
   return new Promise(r=>raf(()=>{setTimeout(r,60)})).then(()=>{(0,eval)(n==='finish'?code.replace(/state==='race'/g,"state==='race'&&finT<.35"):code)})
  },{code,n});
  for(let i=0;i<3;i++)await page.evaluate('qaDraw()');
  await page.screenshot({path:`${out}/${n}.png`});
  if(n==='finish'){
   for(const [stop,tag] of [[2.4,'finish2'],[9,'finish3']]){
    await page.evaluate(stop=>{while(state==='race'&&finT<stop)update(1/90);t+=.7},stop);
    for(let i=0;i<3;i++)await page.evaluate('qaDraw()');
    await page.screenshot({path:`${out}/${tag}.png`})
   }
  }
  bad.push(...errors.map(e=>n+': '+e));await ctx.close()
 }};
 await Promise.all([0,1,2,3].map(i=>work(names.filter((_,j)=>j%4===i))));
 await browser.close();server.close();
 if(bad.length){console.log('ERRORS',bad.slice(0,8));process.exit(1)}
})().catch(e=>{console.error(e);process.exit(1)});
