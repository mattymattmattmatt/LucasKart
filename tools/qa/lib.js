// Shared browser harness for LucasKart QA. Serves the repository on a free
// local port and opens the real game page in Chromium.
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const root=path.resolve(process.env.LK_ROOT||path.join(__dirname,'../..'));
const types={'.html':'text/html','.js':'text/javascript','.md':'text/plain'};
function serve(){
 return new Promise(done=>{
  const server=http.createServer((req,res)=>{
   const file=path.join(root,decodeURIComponent(req.url.split('?')[0]).replace(/\/$/,'/index.html'));
   if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
   res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});
   fs.createReadStream(file).pipe(res)
  }).listen(0,'127.0.0.1',()=>done(server))
 })
}
// The container has no GPU, so ask for the shader path explicitly.
async function open(browser,server,{query='?road=gpu',context={},init}={}){
 const ctx=await browser.newContext({viewport:{width:1280,height:720},...context});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 if(init)await page.addInitScript(init);
 await page.goto(`http://127.0.0.1:${server.address().port}/index.html${query}`);
 await page.waitForFunction('window.kartReady',null,{timeout:60000});
 return {page,errors,ctx}
}
// Drives a kart along the racing line. `skill` turns on the advanced moves.
const pilot=`(()=>{
 window.qaPilot=(skill=0)=>{
  const bend=wrapAngle(tangent(me.s+120)-tangent(me.s+20));
  let want=clamp(bend*30,-24,24),near=190;
  for(const p of [...pads,...ramps]){const d=gap(p.s,me.s);if(d>0&&d<near&&abs(p.x-me.x)<44){near=d;want=p.x}}
  const e=wrapAngle(tangent(me.s+62)-me.heading)*2.3+clamp((want-me.x)*.02,-.5,.5);
  const cv=abs(wrapAngle(tangent(me.s+150)-tangent(me.s+8)));
  let drift=me.slide?abs(e)>.18&&cv>.3&&Math.sign(e)===me.slide:cv>.62&&abs(e)>.42&&!me.air;
  if(skill&&me.air>.4)drift=floor(clock*9)&1;
  // Rock left and right through the slide, which charges the bigger turbos.
  window.qaSteer=clamp(e+(skill&&me.slide?(floor(clock/.22)%2?.35:-.45)*me.slide:0),-1,1);
  delete keys.ShiftLeft;if(drift)keys.ShiftLeft=1;keys.ArrowUp=1;
  if(me.hold&&me.delay<=0&&Math.random()<.02)use(me)
 };
 steerInput=()=>window.qaSteer||0;
})()`;
module.exports={serve,open,pilot,chromium,root};
