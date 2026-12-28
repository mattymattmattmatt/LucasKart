// Script time per race frame, at phone size. LK_ROOT can point at another
// build for comparison. This measures the game's own work, not GPU speed.
const {serve,open,pilot,chromium}=require('./lib');
(async()=>{
 const s=await serve(),b=await chromium.launch();
 const {page}=await open(b,s,{context:{viewport:{width:844,height:390},deviceScaleFactor:2,hasTouch:true,isMobile:true}});
 await page.evaluate(pilot);
 const out=await page.evaluate(async()=>{
  const raf=requestAnimationFrame.bind(window);requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,80));
  const res=[];
  // The container has no GPU, so time spent in the ground shader is reported
  // separately from the game's own drawing, and only sampled now and then.
  let gpu=0;if(typeof lens==='object'){const d=lens.draw;let last=0;lens.draw=(...a)=>{const q=performance.now(),r=last++%40?lens.live:d(...a);gpu+=performance.now()-q;return r}}
  const frames=160;
  for(const c of [7,9,14]){
   story=false;choose(c);const a=performance.now();start();const bake=performance.now()-a;auto=false;
   if(window.raceSides||typeof raceSides==='function')renderScale(2,raceSides());else renderScale(1);
   for(let i=0;i<130&&count>0&&(i<30||typeof lens!=='object');i++){update(1/40);world();hud();warmGrid()}
   count=0;const ms=[];
   for(let f=0;f<frames;f++){
    for(let i=0;i<2;i++){qaPilot(1);update(1/60)}
    buttons=[];gpu=0;const q=performance.now();world();hud();ms.push(performance.now()-q-gpu);window.qaGpu=gpu;
    if(f%30===0)await new Promise(raf)
   }
   ms.sort((x,y)=>x-y);res.push({c,bake:Math.round(bake),median:+ms[frames>>1].toFixed(1),p95:+ms[floor(frames*.95)].toFixed(1),shader:+(window.qaGpu||0).toFixed(1),worst:+ms[frames-1].toFixed(1)})
  }
  return res
 });
 console.log(process.env.LK_ROOT||'this build',JSON.stringify(out));await b.close();s.close()
})().catch(e=>{console.error(e);process.exit(1)});
