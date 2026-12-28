// Painted skies and fixed world lighting. Bake road light once, project with the track.
const sunAngle=.41,skyWidth=2048;
let night,coast,skyLayers,lightSide,setting,skyX;
function surface(w,h){
 let a=document.createElement('canvas');a.width=w;a.height=h;return a
}
function wash(p,x,y,w,h,stops){
 let grad=p.createLinearGradient(x,y,x,y+h);
 stops.forEach((color,i)=>grad.addColorStop(i/(stops.length-1),color));
 p.fillStyle=grad;p.fillRect(x,y,w,h)
}
const glows=new Map();
function glow(p,x,y,w,h,color,alpha=1){
 if(!glows.has(color)){
 let a=surface(128,128),ctx=a.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64);
 for(let [d,o] of [[0,'ff'],[.2,'ac'],[.5,'48'],[1,'00']])r.addColorStop(d,color+o);
 ctx.fillStyle=r;ctx.fillRect(0,0,128,128);glows.set(color,a)
 }
 let old=p.globalAlpha;p.globalAlpha*=alpha;
 p.drawImage(glows.get(color),x-w,y-h,w*2,h*2);p.globalAlpha=old
}
function skyView(a){
 lightSide=sin(sunAngle-a);
 skyX=320+mod((sunAngle-a)*skyWidth/tau+skyWidth/2,skyWidth)-skyWidth/2;
 let shift=mod(a/tau*skyWidth+skyOffset(course),skyWidth);
 for(let x=-shift;x<W;x+=skyWidth)g.drawImage(skyLayers[0],x,0);
 if(setting)wash(g,0,0,W,107,['rgba(183,95,152,'+setting*.21+')','rgba(255,140,57,'+setting*.38+')'])
}
const shadowArt={};
function* bakeLight(p){
 night=[9,11,14].includes(course);coast=[0,3,5,6,7,11,12].includes(course);
 skyLayers=[img['horizon'+horizons[course]]];
 p.save();p.setLineDash([]);
 if(course!==14){
 // Worn racing lines and fine shoulder highlights follow the actual spline.
 for(let d of [-57,-53,-33,-25,25,33,53,57]){
 p.beginPath();for(let s=0;s<L;s+=5){let q=pos(s,d);p.lineTo(q.x,q.y)}
 p.closePath();p.lineWidth=abs(d)===57?1.5:abs(d)===53?6:4;
 p.strokeStyle=abs(d)===57?'#fff6de92':abs(d)===53?'#15112a31':'#0e193a14';p.stroke()
 }
 p.fillStyle=night?'#08092d73':'#2114370a';p.fillRect(0,0,N,N);
 for(let s=0;s<L;s+=3){
 let q=pos(s,rand(108)-54);p.fillStyle=s%2?'#f8eeee22':'#0a0c3524';p.fillRect(q.x,q.y,rand(4)+1,1)
 }
 }else{
 p.fillStyle='#0528544d';p.fillRect(0,0,N,N);
 for(let s=0;s<L;s+=640){
 let q=pos(s,-12);glow(p,q.x,q.y,353,354,'#aeff9b',.31)
 }
 for(let i=0;i<62000;i++){if(i%8000===0)yield;p.fillStyle=i%2?'#b2faba20':'#0b203026';p.fillRect(rand(N),rand(N),2,3)}
 }
 let batch=0;for(let o of scenery){
 if(++batch%16===0)yield;
 let {x,y,h,kind}=o,im=img[kind],w=im?h*im.width/im.height:h*.32;
 if(kind==='arch')continue;
 glow(p,x,y,w*.74,w*.45,'#110e34',.6);
 if(!night||kind==='goal'){
 if(im&&!shadowArt[kind]){
 let a=surface(im.width,im.height),q=a.getContext('2d');q.drawImage(im,0,0);
 q.globalCompositeOperation='source-in';q.fillStyle='#101744';q.fillRect(0,0,a.width,a.height);shadowArt[kind]=a
 }
 p.save();p.translate(x,y);p.rotate(sunAngle);p.globalAlpha=.34;
 if(im){p.rotate(-Math.PI/2);p.drawImage(shadowArt[kind],-w/2,-h*1.45,w,h*1.45)}
 else{p.fillStyle='#101334';p.fillRect(-h*.8,-2,4+h*.8,4)}
 p.restore()
 }
 if(night&&course!==14){
 let col=kind.startsWith('tower')||kind==='wheel'?'#ff4fb3':kind==='lamp'?'#50edff':'#815aff';
 glow(p,x,y,166,162,col,.45);
 for(let i=0;i<65;i++){
 p.fillStyle=col+'39';p.fillRect(x+rand(104)-52,y+rand(102)-51,rand(24)+2,1)
 }
 }
 }
 for(let pad of pads){let q=pos(pad.s,pad.x);glow(p,q.x,q.y,38,38,'#26faff',night?.63:.33)}
 p.restore()
}
function roadLight(){
 if(course===14)return;
 wash(g,0,horizon,640,H-horizon,night?['#a055c57d','#25145e14','#100c4444']:['#ffe1af55','#ffc57a09','#08134042']);
 if(setting){
 g.globalAlpha=setting;
 wash(g,0,horizon,640,H-horizon,['#ffb1508a','#b6555626','#33184862']);
 g.globalAlpha=1
 }
 if(weather.wet)wetRoad();
 if(!night&&skyX>-240&&skyX<880){
 g.save();g.globalAlpha=1-weather.cloud*.86;
 glow(g,skyX,101,257,111,'#ffce79',.23+setting*.23);
 glow(g,skyX,113,65,237,'#fff2bd',.15+setting*.11);g.restore()
 }
}
// Wet-road highlights stay below the karts. A second pass draws the
// flying droplets above the surface only while rain is falling.
function wetRoad(){
 const w=weather;
 g.save();g.globalAlpha=w.wet;
 wash(g,0,horizon,W,H-horizon,['#bfe4f56c','#5c94b343','#18406d50']);
 glow(g,skyX,horizon+34,132,139,'#d2eaff',.52);
 for(let i=0;i<18;i++){
  const u=mod(i*.317+me.s/385,1),offset=(i%2?-1:1)*(39+mod(i*67,246));
  const x=320+offset*(.4+u*u)-me.yaw*65,y=horizon+11+u*u*246;
  g.globalAlpha=w.wet*.26*sin(u*Math.PI);
  line(x,y,x+6+26*u,y,'#b6e6ff',.65+u);
  if(w.rain){
   const age=mod(clock*2.45+i*.457,1);
   g.globalAlpha=w.rain*(1-age)*.65*sin(u*Math.PI);
   g.beginPath();g.ellipse(x,y,1+6*age*u,.45+1.2*age*u,0,0,tau);
   g.strokeStyle='#dcf6ff';g.lineWidth=.83;g.stroke()
  }
 }
 g.restore()
}
function tyreSpray(c,yaw){
 const strength=weather.wet*clamp((c.v-35)/150,0,1);
 if(!strength||cos(yaw)<.25)return;
 const a=round(yaw*48/tau)*tau/48;
 g.save();
 for(const side of [-1,1]){
  const x=side*4.025*cos(a)-4.2*sin(a);
  const y=(side*4.025*sin(a)+4.2*cos(a))*.36-1.65;
  glow(g,x,y,2.5,1.05,'#def4ff',strength*.29);
  for(let j=0;j<6;j++){
   const u=mod(clock*3.95+j*.417+c.id*.51+side*.39,1);
   const dx=side*(1.65+j*.36)-c.yaw*3;
   g.globalAlpha=strength*(1-u)*.64;
   const px=x+dx*u,py=y+u*2.1-sin(u*Math.PI)*(.45+(j%3)*.39);
   line(px,py,px+dx*.17,py+.24,'#e7fbff',.16+.17*u)
  }
 }
 g.restore()
}
function propLight(o,x,y,k,w,h){
 if(o.kind==='lamp'){
 glow(g,x,y-h*.8,h*.53,h*.53,'#59f3ff',.64);glow(g,x,y-h*.8,h*.25,h*.25,'#fff5bb',.85)
 }else if(o.kind==='wheel'){
 for(let j=0;j<16;j++){
 let a=j*tau/16;glow(g,x+w*.43*cos(a),y-h*.6+h*.35*sin(a),k*15,k*15,j%2?'#5cfaff':'#ffae42',.58+.34*sin(t*4+j))
 }
 }else if(o.kind.startsWith('tower'))glow(g,x,y-h*.94,w*.68,h*.18,'#38eaff',.48);
 if(k<.94){
  const haze=(.94-k)*(.48+.19*weather.cloud);
  glow(g,x,y-h*.53,w*.86,h*.72,night?'#8e64e7':'#c3e5fc',haze*(1-setting));
  if(setting)glow(g,x,y-h*.53,w*.86,h*.72,'#ffb384',haze*setting)
 }
}
const litFrames=new Map();
function litSprite(id,yaw,pose){
 let view=mod(round(yaw*48/tau),48)/2,side=night?0:Math.sign(lightSide),warm=round(setting*10);
 const finish=(id===pick||split.active&&id===split.picks[1])?finishFor(id):0;
 let key=[id,variant(id),workshop.config(id)?.join(''),finish,view,pose,side,warm,night,course===14].join('/');
 let a=litFrames.get(key);
 if(!a){
 if(litFrames.size>220)litFrames.delete(litFrames.keys().next().value);
 a=surface(144,144);let p=a.getContext('2d');
 p.save();p.scale(2,2);if(view>12){p.translate(72,0);p.scale(-1,1)}
 p.drawImage(paintedKart(id,min(view,24-view),pose,view>12,2,0,false,finish),0,0,72,72);p.restore();
 // Canvas compositing keeps newly encountered angles off the readback path.
 p.globalCompositeOperation='source-atop';
 let ramp=p.createLinearGradient(72+side*52,8,72-side*52,144);
 ramp.addColorStop(0,night?'#83e8ff66':'rgba(255,'+round(239-5.2*warm)+','+round(181-7.1*warm)+','+(.22+.018*warm)+')');
 ramp.addColorStop(.46,'#fff1cf00');ramp.addColorStop(1,night?'#190e485e':'#180f3138');
 p.fillStyle=ramp;p.fillRect(0,0,144,144);
 litFrames.set(key,a)
 }
 return a
}
function warmGrid(){
 // Spread the opening views over the lights. Prioritise the actual grid angles.
 if(warmIndex>=cars.length*15)return;
 const c=cars[warmIndex%cars.length],pass=floor(warmIndex++/cars.length);
 let yaw=pass<3?c.gridYaw||0:[-.13,.13,-.26,.26,-.39,.39][(pass-3)%6];
 litSprite(c.id,yaw,pass<3?pass:pass<9?3:1)
}
function litKart(id,yaw,pose,reflect){
 const a=litSprite(id,yaw,pose);
 g.save();g.imageSmoothingEnabled=true;
 if(reflect&&(night||weather.wet)){
 g.save();g.scale(1,-.56);
 for(let i=0;i<4;i++){
 g.globalAlpha=(4-i)*(night?.067:.055*weather.wet);
 g.drawImage(a,0,120-14*i,144,14,-9,i*1.75-.35,18,1.8)
 }
 g.restore()
 }
 g.drawImage(a,-9,-17,18,18);g.restore()
}
function kartLight(c,yaw){
 let b=c.boost>0,drift=c.drift>.05;
 if(b||drift||night){
 let custom=workshop.config(c.id);
 let col=b?workshop.flames[custom?.[8]||0]:drift?'#ffa73d':custom?.[0]?finishes[custom[0]][1]:paint[c.id];
 glow(g,0,0,13,4,col,b?.82:.46)
 }
 if(c.spin||cos(yaw)<.7)return;
 for(let s of [-1,1]){
 let angle=round(yaw*48/tau)*tau/48;
 let x=(s*10.1*cos(angle)-21*sin(angle))*.25;
 let y=(45.9+7.56*cos(angle)+s*3.636*sin(angle))*.25-17;
 let lamp=workshop.lamps[workshop.config(c.id)?.[6]||0];
 glow(g,x,y,2.2,1.65,lamp,night?.84:.48);
 oval(x-.16,y-.14,.27,.16,'#fff2cc');
 if(night||weather.wet)glow(g,x,1.1,1.8,2.7,lamp,night?.5:.49*weather.wet)
 }
}
function floodlights(p){
 p.save();p.globalCompositeOperation='lighter';
 for(let x of [534,1474,2574,3534]){
 glow(p,x,21,170,110,'#70beff',.71);
 glow(p,x,21,84,40,'#d6fffc',.94);
 for(let s of [-1,1]){
 p.beginPath();p.moveTo(x,17);p.lineTo(x+s*260,163);p.lineTo(x+s*41,163);p.closePath();p.fillStyle='#86ccff18';p.fill()
 }
 }
 for(let x=3;x<4096;x+=19)if(x<605||x>1440)glow(p,x,103+rand(41),7,6,'#ffdb92',.38);
 p.restore()
}
