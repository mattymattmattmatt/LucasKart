// Runs whole races without drawing and reports finishing position and times.
// usage: node tools/qa/balance.js [skill 0|1] [races per circuit]
const {serve,open,pilot,chromium}=require('./lib');
const skill=+(process.argv[2]??1),races=+(process.argv[3]||3);
(async()=>{
 const server=await serve(),browser=await chromium.launch(),rows=[];
 const lists=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14]];
 const problems=[];
 await Promise.all(lists.map(async list=>{
  const {page,errors}=await open(browser,server);
  await page.evaluate(pilot);
  for(const course of list)rows.push(await page.evaluate(({c,skill,races})=>{
   requestAnimationFrame=()=>0;story=false;choose(c);
   const out={course:c,name:routes[c].name,me:0,best:0,place:0,drifts:0,tricks:0,drafts:0,off:0};
   for(let r=0;r<races;r++){
    start();auto=false;let guard=0;
    while(state==='race'&&guard++<90*400){qaPilot(skill);update(1/90)}
    if(state==='race')throw Error('race never ended on '+out.name);
    out.me+=me.finishTime/races;out.place+=finishPlace/races;
    out.best+=Math.min(...cars.slice(1).map(k=>k.done?k.finishTime:me.finishTime+9))/races;
    for(const k of ['drifts','tricks','drafts','off'])out[k]+=(stats[k]||0)/races
   }
   return out
  },{c:course,skill,races}));
  problems.push(...errors)
 }));
 await browser.close();server.close();
 rows.sort((a,b)=>a.course-b.course);
 for(const r of rows)console.log(r.name.padEnd(17),'me',r.me.toFixed(1).padStart(6),' best rival',r.best.toFixed(1).padStart(6),' place',r.place.toFixed(1),' drifts',r.drifts.toFixed(1),' tricks',r.tricks.toFixed(1),' slipstreams',r.drafts.toFixed(1),' off-road',r.off.toFixed(1)+'s');
 const mean=k=>rows.reduce((a,r)=>a+r[k],0)/rows.length;
 console.log('MEAN'.padEnd(17),'me',mean('me').toFixed(1),' best rival',mean('best').toFixed(1),' place',mean('place').toFixed(2));
 if(problems.length){console.log('ERRORS',problems);process.exit(1)}
})().catch(e=>{console.error(e);process.exit(1)});
