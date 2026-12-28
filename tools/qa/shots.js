// Races every circuit and saves screenshots for visual review.
// usage: node tools/qa/shots.js <outdir> [courses=0,1,..] [seconds=9,24] [scale=1] [query]
const {serve,open,pilot,chromium}=require('./lib'),fs=require('fs');
const [out='.',which='',at='9,24',dpr='1',query='?road=gpu']=process.argv.slice(2);
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const server=await serve(),browser=await chromium.launch();
 const list=which?which.split(',').map(Number):[...Array(15).keys()],times=at.split(',').map(Number),bad=[];
 const run=async mine=>{
  const {page,errors}=await open(browser,server,{query,context:{viewport:{width:1280,height:720},deviceScaleFactor:+dpr}});
  await page.evaluate(pilot);
  for(const c of mine){
   // Freeze the page clock's own updates so each frame is reproducible.
   await page.evaluate(c=>{window.qaRaf??=requestAnimationFrame;story=false;choose(c);start();auto=false;raceQuality.level=2},c);
   let done=0;
   for(const s of times){
    await page.evaluate(n=>{for(let i=0;i<n*90&&state==='race';i++){qaPilot(1);update(1/90)}},s-done+(done?0:3.4));done=s;
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await page.screenshot({path:`${out}/c${String(c).padStart(2,'0')}_${s}.png`})
   }
  }
  bad.push(...errors)
 };
 const lanes=Math.min(4,list.length);
 await Promise.all([...Array(lanes).keys()].map(i=>run(list.filter((_,j)=>j%lanes===i))));
 await browser.close();server.close();
 if(bad.length){console.log('ERRORS',bad.slice(0,6));process.exit(1)}
})().catch(e=>{console.error(e);process.exit(1)});
