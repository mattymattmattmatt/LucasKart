// Tilt is the component of gravity along the screen's horizontal axis.
const prefs={tilt:true,sensitivity:1,music:2,fx:2,pace:1,radar:true,stick:1,fastRoad:true};
try{let saved=JSON.parse(localStorage.lucasPrefs);for(let k in prefs)if(typeof saved[k]===typeof prefs[k])prefs[k]=saved[k]}catch{}
for(let key of ['pace','sensitivity','stick','fx','music'])prefs[key]=clamp(round(prefs[key]),0,key==='music'||key==='fx'?3:2);
function savePrefs(){try{localStorage.lucasPrefs=JSON.stringify(prefs)}catch{}}
let tilt=0,neutral=null,lastTilt=0,asking=false,requested=false,driftTap=0;
function resetTilt(){neutral=null;lastTilt=tilt=0}
addEventListener('orientationchange',resetTilt);
window.screen.orientation?.addEventListener('change',resetTilt);
function sampleTilt(e){
 if(!prefs.tilt||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
 let a=(window.screen.orientation?.angle??window.orientation??0)*tau/360,b=e.beta*tau/360;
 let roll=sin(a)*sin(b)+cos(a)*sin(e.gamma*tau/360)*cos(b);
 if(neutral===null)neutral=roll;
 let d=roll-neutral;
 // Keep small corrections smooth while passing deliberate turns through promptly.
 let aim=clamp(Math.sign(d)*max(0,abs(d)-.02)*[2.65,4.25,5.9][prefs.sensitivity],-1,1);
 tilt=abs(aim-tilt)>.12||aim===0?aim:tilt+.66*(aim-tilt);
 lastTilt=performance.now()
}
function tilting(){return prefs.tilt&&lastTilt>0&&performance.now()-lastTilt<1800}
async function enableTilt(){
 if(!touch||!prefs.tilt||requested||asking)return;
 asking=requested=true;
 try{
 let api=window.DeviceOrientationEvent;
 if(api?.requestPermission&&await api.requestPermission()!=='granted')return;
 addEventListener('deviceorientation',sampleTilt)
 }catch{}finally{asking=false}
}
function steerInput(){
 let key=Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'));
 if(key)return key;
 if(padMode)return padSteer();
 if(!touch)return 0;
 let held=Object.values(fingers).find(f=>f.moved);
 if(held)return held.axis;
 return tilting()?tilt:0
}
function gesture(e,x,first){
 let id=e.pointerId;
 if(first){
 const sensor=tilting();
 fingers[id]={x,axis:0,sensor};
 if(sensor)tapHalf(x)
 }else if(!fingers[id].sensor){
 let f=fingers[id],d=x-f.x;
 if(abs(d)>4)f.moved=true;
 f.axis=f.moved?clamp(d/36,-1,1):0;
 // Allow immediate countersteering even after a long swipe.
 if(abs(d)>36)f.x=x-f.axis*36
 }
}
function tapHalf(x){
 if(count>0)return;
 if(x>=320)use(me);
 else driftTap=driftTap>0?0:abs(steerInput())>.06?.88:.21
}
function lift(e){
 let f=fingers[e.pointerId];
 if(f&&!f.moved&&!f.sensor&&state==='race')tapHalf(f.x);
 delete fingers[e.pointerId]
}
function options(){
 screenHead('SETTINGS',padMode?'CONTROLLER':tilting()?'TILT CONNECTED':prefs.tilt?'TILT   /   DRAG BACKUP':'DRAG STEERING');
 let list=[['tilt','STEER',['DRAG','TILT']],['sensitivity','TILT FEEL',['SOFT','NORMAL','FAST']],['pace','RIVALS',['CLUB','PRO','ACE']],['radar','MINIMAP',['OFF','ON']],['music','MUSIC',['OFF','LOW','MID','HIGH']],['fx','EFFECTS',['OFF','LOW','MID','HIGH']]];
 if(isTV)list=[['stick','STICK FEEL',['SOFT','NORMAL','FAST']],['fastRoad','ROAD',['DETAIL','FAST']],...list.slice(2)];
 list.forEach(([key,title,values],i)=>{
 let n=+prefs[key];
 const x=24+i%2*302,y=70+floor(i/2)*51,w=289,h=41;
 const p=cutPanel(x,y,w,h,8);
 g.save();g.clip(p);
 wash(g,x,y,w,h,['#2b4878','#15294d','#152443']);
 g.save();g.translate(x+177,y);g.transform(1,0,-.32,1,0,0);
 wash(g,0,0,144,h,['#c9fcff','#64e5ff','#30abfe']);box(3,0,2,h,'#ffffffaa');g.restore();
 lettering(title,x+15,y+20,19,white,100,'left');
 lettering(values[n],x+229,y+19,18,navy,91);
 for(let j=0;j<values.length;j++)box(x+149-(values.length-j)*9,y+18,6,6,j<=n?cyan:'#0a1431');
 g.restore();frameEdge(p,false,'#6897d0');
 buttons.push({x,y,w,h,fn:()=>{
 prefs[key]=values.length===2?!n:(n+1)%values.length;
 if(key==='tilt'){requested=false;resetTilt();if(!prefs.tilt)removeEventListener('deviceorientation',sampleTilt)}
 if(key==='music'||key==='fx')muted=false;
 savePrefs();menuConfirm()
 }})
 });
 text(padMode?'Press Cross to change the selected setting.':'Tap left in a turn to drift. Tap right to fire.',320,231,11,gold);
 text(padMode?'Move with the D-pad or left stick. Press Circle to return to the title.':'Hold level at the start. No tilt? Slide a finger to steer.',320,252,10,white);
 button(24,289,106,40,'< HOME',()=>go('home'),white);
 if(isTV)button(140,289,150,40,'CONTROLLER',openPadHelp,aqua);
 else button(140,289,150,40,'RE-CENTRE',()=>{requested=false;resetTilt()},aqua);
 button(300,289,135,40,'TOUR CODE',progressDialog,aqua);
 button(445,289,171,40,'RESET STORY',askReset,'#ff927d')
}
pages.options=options;
