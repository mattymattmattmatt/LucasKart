// Each illustrated sheet uses the family roster's 4 x 4 order.
const castViews={};
function prepareCast(){
 for(let key of ['front','profile','back','quarter']){
 const sheet=img[key],cell=sheet.width/4;
 castViews[key]=names.map((name,i)=>{
 const side=key==='front'?floor(cell)-4:208;let tile=surface(side,side),ctx=tile.getContext('2d');
 ctx.imageSmoothingQuality='high';
 ctx.drawImage(sheet,(i%4)*cell+2,floor(i/4)*cell+2,cell-4,cell-4,0,0,side,side);
 // Reject the faint matte around the rear views, retaining soft hair edges.
 let data=ctx.getImageData(0,0,side,side),v=data.data;
 for(let j=3;j<v.length;j+=4)v[j]=key==='front'?(v[j]-110)*1.79:(v[j]-55)*1.3;
 ctx.putImageData(data,0,0);
 if(key==='front')img[name]=tile;
 return tile
 })
 }
}
// Draw each requested cel at double resolution, keeping the large atlas out of phone memory.
const paintedFrames=new Map(),showroomFrames=new Map();
function paintedKart(id,angle,pose,mirror=false,detail=2,breathe=0,reflected=false,finish=0){
 const custom=workshop.config(id);
 if(custom)finish=custom[0];
 const decal=custom?.[1]??finish,trimColour=custom?.[2]??finish,wing=custom?.[3]??(finish>=4?4:0),hub=custom?.[4]||0,tread=custom?.[5]||0,lamps=custom?.[6]||0,pipes=custom?.[7]??(finish?1:0);
 const key=[id,variant(id),custom?.join(''),angle,pose,+mirror,detail,breathe,+reflected,finish].join('/');
 const frames=detail>=4?showroomFrames:paintedFrames;
 if(frames.has(key))return frames.get(key);
 const a=surface(72*detail,(reflected?88:72)*detail),p=a.getContext('2d');
 p.scale(detail,detail);p.lineJoin=p.lineCap='round';
 const theta=angle*tau/24,s=sin(theta),c=cos(theta),phase=[2,5,7].includes(pose),lean=pose===4||pose===5;
 const edge='#221925',hue=finish?finishes[finish][1]:paint[id],accent=finishes[trimColour][2],sunX=-7+10*sin(theta*2);
 function tint(hex,k){
 return '#'+[1,3,5].map((i,j)=>clamp(round(parseInt(hex.slice(i,i+2),16)*k+(k>1?[25,17,10]:[2,3,10])[j]),0,255).toString(16).padStart(2,'0')).join('')
 }
 function gradient(y,h,...colors){
 let q=p.createLinearGradient(0,y,0,y+h);
 colors.forEach((col,i)=>q.addColorStop(i/(colors.length-1),col));return q
 }
 function shape(path,fill,stroke=edge,w=.85){
 if(fill){p.fillStyle=fill;p.fill(path)}
 if(stroke){p.strokeStyle=stroke;p.lineWidth=w;p.stroke(path)}
 }
 function curve(d,...args){shape(new Path2D(d),...args)}
 function oval(x,y,w,h,fill,stroke,width){
 let q=new Path2D();q.ellipse(x,y,w,h,0,0,tau);shape(q,fill,stroke,width)
 }
 function roundel(x,y,w,h,colors,stroke=edge,width=.85){
 p.save();p.translate(x,y);p.scale(1,h/w);
 let q=p.createRadialGradient(-.35*w,-.54*w,0,0,0,w);
 colors.forEach((col,i)=>q.addColorStop(i/(colors.length-1),col));
 oval(0,0,w,w,q,stroke,width*w/h);p.restore()
 }
 const enamel=['#fcffed',tint(hue,1.39),hue,tint(hue,.72),tint(hue,.32)];
 const skin=['#fff4cd','#ffdfa9','#fab885','#c97455'];
 const rim=['#fffde2','#c0d5df','#6b8295','#2e354a'];
 // Looking up from below the road reverses depth in the mirrored cel.
 const pitch=reflected?-.36/.8:.36;
 function project(side,fwd,y){return [36+side*c+fwd*s,y+pitch*(side*s-fwd*c)]}
 // Orthographic points shared by axles, cockpit, fairings and lamps.
 const ac=abs(c),roll=pose===0||pose>=13?0:phase?.58:.12;
 const axle=16.8,track=16.1,base=52.4;
 function rubber(){return gradient(-9,18,'#71788a','#383847','#242432','#0e101b','#2d2b37')}
 const wheels=[];
 for(let side of [-1,1])for(let end of [-1,1]){
 let [x,y]=project(side*track,end*axle,base);
 wheels.push({x,y,end,side})
 }
 wheels.sort((a,b)=>(a.y-b.y)*pitch);
 // Project both ends of the axle and the circular sidewalls together.
 // The rim, tread, fender and shadow all use this same view of the wheel.
 function tyre({x,y,end,side}){
 const turn=theta+(end>0?(lean?-.27:pose===3?.15:0):0);
 const sn=sin(turn),cs=cos(turn),face=abs(sn),sign=sn<0?-1:1;
 const half=end<0?5.6:5.15,ax=cs*half*sign,ay=pitch*face*half;
 const radius=8.65;
 p.save();p.translate(x,y+(pose===6?.7:0));
 const tyrePath=new Path2D();
 // Tangent points of the sidewall ellipses along the tyre drum.
 const start=atan2(-cs,pitch);
 function surfacePoint(a,m){
 return [m*ax+sn*radius*cos(a),m*ay+radius*(sin(a)-pitch*cs*cos(a))]
 }
 for(let m of [1,-1])for(let j=0;j<=24;j++){
 const a=start+(m===1?0:Math.PI)+j*Math.PI/24;
 tyrePath.lineTo(...surfacePoint(a,m))
 }
 tyrePath.closePath();
 shape(tyrePath,rubber(),edge,.72);
 p.save();p.clip(tyrePath);
 for(let m of (tread===1?[]:tread===4?[-.3,.3]:[-.55,0,.55])){
 let groove=new Path2D();
 for(let j=0;j<=18;j++)groove.lineTo(...surfacePoint(start+Math.PI+Math.PI*j/18,m));
 shape(groove,null,'#0c0b1bba',.73)
 }
 if(tread>1&&tread!==4){
 for(let m of (tread>4?[-.65,.65]:[-.78])){
 let line=new Path2D();
 for(let j=0;j<=22;j++)line.lineTo(...surfacePoint(start+Math.PI+Math.PI*j/22,m));
 shape(line,null,workshop.treads[tread],tread===2?1.65:.9)
 }}
 if(tread!==1)for(let i=0;i<8;i++){
 const a=start+Math.PI+Math.PI*mod((i+roll)/8,1);
 for(let m of [-1,1]){
 let u=surfacePoint(a,.95*m),v=surfacePoint(a-.14,.42*m);
 let slot=new Path2D();slot.moveTo(...u);slot.lineTo(...v);shape(slot,null,'#0a0a188c',tread===4?1.95:.58)
 }}
 p.restore();
 if(face>.04){
 p.save();p.transform(face,-pitch*cs*sign,0,1,ax,ay);
 roundel(0,0,8.45,8.45,['#626578','#262639','#141321','#242335'],edge,.44);
 if(side===sign){
 if(tread>1&&tread!==4)oval(0,0,7.3,7.3,null,workshop.treads[tread],tread===2?1.4:.73);
 roundel(0,0,6.05,6.05,custom||finish?['#fffdeb',accent,tint(accent,.55)]:['#ffefaf','#fbc562','#8a4a29']);
 oval(0,0,4.87,4.87,'#282330');
 p.rotate(roll);
 const spokes=custom?[5,13,0,5,4,10,6,8][hub]:finish?6+finish%3:5;
 if(hub===2)roundel(0,0,4.8,4.8,['#fff',accent,tint(accent,.55)],edge,.3);
 for(let j=0;j<spokes;j++){
 p.rotate(tau/spokes);
 const spokesArt=['M-1 0L-1.8 -4.8L.8 -5L1 0Z','M-.3 0L-.32 -5H.33L.3 0Z','','M1 0L-2 -3L-1 -5H1L0 -3Z','M-1.3 0V-5H1.3V0Z','M0 0L-2 -4.5L0 -5Z','M0 0L-2 -5H-1L0 -3L1 -5H2Z','M-1.2 0L0 -5L1.2 0Z'];
 curve(spokesArt[hub],gradient(-5,5,'#fff7cc',custom||finish?accent:'#e4a443','#77472c'),null)
 }
 roundel(0,0,2.45,2.45,enamel);
 oval(0,0,.78,.78,'#ffecb6',null)
 }
 p.restore()
 }
 p.restore()
 }
 wheels.slice(0,2).forEach(tyre);
 function hull(y,w,d,fill){
 const path=new Path2D();
 for(let j=0;j<=48;j++){
 let u=j*tau/48,h=q=>Math.sign(q)*Math.pow(abs(q),.58);
 let [x,v]=project(w*h(cos(u)),d*h(sin(u)),y);
 if(j)path.lineTo(x,v);else path.moveTo(x,v)
 }
 path.closePath();shape(path,fill,edge,.65)
 }
 hull(52,16,23,'#171723');
 hull(49,16,23,gradient(43,15,'#8793a5','#282331','#586179'));
 hull(47,16,22,gradient(39,16,tint(hue,1.2),hue,tint(hue,.42)));
 hull(44,15,20,gradient(38,15,tint(hue,1.2),hue,tint(hue,.65)));
 oval(36-3*s,43,14,5,'#171925');
 // A wing with swept endplates, projected from the same axes as the tyres.
 function spoiler(){
 const wingHeight=[35+(id%3)*1.2,41,37,35,32,36,33,31][wing];
 function plate(points,col,stroke=edge,width=.55){
 let d=new Path2D();
 for(let q of points)d.lineTo(...project(...q));
 d.closePath();shape(d,col,stroke,width)
 }
 for(let m of [-1,1]){
 plate([[9*m,-16,45],[10*m,-22,wingHeight],[13*m,-22,wingHeight],[11*m,-15,45]],'#363443');
 }
 for(let m of [-1,1]){
 let h=wingHeight;
 if(wing===1){
 plate([[0,-20,h],[m*17,-19,h],[m*17,-23,h+1],[0,-24,h+3]],accent);
 plate([[0,-24,h+3],[m*17,-23,h+1],[m*17,-23,h+2],[0,-24,h+4]],tint(hue,.75));continue
 }
 if(wing===6||wing===3)plate([[m*(wing===3?4:0),-24,h+5],[m*17,-23,h+3],[m*17,-20,h+2],[m*(wing===3?4:0),-20,h+3]],accent);
 if(wing===2||wing===5||wing===7){
 let peak=wing===5?10:wing===7?5:1;
 plate([[m*4,-22,h+1],[m*19,-21,h-peak],[m*21,-25,h-peak],[m*20,-24,h+1]],accent);
 if(wing===7)for(let f of [12,16])plate([[m*(f-5),-23,h],[m*f,-22,h-6],[m*f,-24,h-3],[m*(f-2),-24,h]],accent);
 }
 plate([[0,-23,h],[m*20,-24,h-1.6],[m*19,-24,h+1.9],[0,-23,h+3.1]],tint(hue,.69));
 plate([[0,-16,h],[m*19,-18,h-2],[m*20,-24,h-1.6],[0,-23,h]],tint(hue,1.18));
 plate([[0,-22,h],[m*20,-23,h-1.8],[m*20,-24,h-1.6],[0,-23,h+.65]],'#ffe9a1',null);
 plate([[m*19,-13,h+1],[m*19,-24,h-5],[m*19,-25,h+1],[m*19,-20,h+3]],tint(hue,.85));
 if(wing||finish||custom){
 plate([[m*7,-24,h],[m*14,-24,h-1],[m*11,-24,h+2],[m*4,-24,h+2.55]],accent,null);
 if(wing===4||wing===7)plate([[m*13,-20,h-1],[m*21,-22,h-5],[m*22,-24,h-4],[m*19,-24,h]],accent,edge,.45)
 }
 plate([[m*19,-16,h],[m*19,-24,h-3.7],[m*19,-24,h-2]],'#fff0bb',null)
 }
 }
 if(c<=0)spoiler();
 // The shoulders stay seated, while the driver shifts weight before release,
 // follows through and settles. The far glove is hidden by the cockpit.
 const throwLean=[-.116,.159,.084,.022][pose-9]||0;
 const recoil=pose===8?-1:pose===6?1:0;
 const dx=36-4*s+(lean?1:0)+throwLean*6;
 const height=[39,33,40,39,38,38,36,40,38,38,40,34,36,37,37,38,[0,30,33,35,36,39][bessicaAge()],40][id];
 const view=angle<1.5?'back':angle<4.5?'quarter':angle<8.5?'profile':'front';
 const cloth=id===17?'#272332':variant(id)===7?'#125342':variant(id)===6?'#702144':['#232838','#f6e7c8','#aec4a3','#312e33','#29365a','#282833','#155142','#acb4be','#2b484c','#24232a','#1e2837','#94a27a','#55c1c5','#e9eef3','#eee5dc','#be216e',['','#faaa88','#b293cd','#196044','#196044','#892440'][bessicaAge()]][id];
 const shoulder=45+breathe*.62+(phase?.21:0)-1.15*recoil-(pose===10?.7:0);
 p.save();p.translate(dx,shoulder);
 p.rotate(throwLean+breathe*.022+(lean?.119:pose===8?-.155:pose===7?.105:pose===3?.052:pose===6?-.05:0));
 // His separate portrait sheet already has the intended proportions.
 const nativeDad=id===2&&(view==='front'||view==='profile');
 const width=height*(nativeDad?1:view==='profile'?.97:.92);
 p.imageSmoothingQuality='high';
 const art=view==='front'&&pose>=13?expression(id,pose-12):driverFace(id,view);
 p.drawImage(art,-width/2,-height,width,height);
 p.restore();
 if(angle>=4.5){
  const wx=36+12*s,wy=40-3.5*c,rx=1.6+6.9*ac;
  oval(wx,wy,rx,4.6,null,'#211d2b',2.2);
  oval(wx,wy-.45,rx,4.6,null,'#998276',.53);
  for(let m of [-1,1]){
   if(m===1&&angle<8.5)continue;
   let x=wx+m*rx*.92,y=wy+(lean?m*1.8:0)-.5;
   p.save();p.translate(x,y);p.scale(-m,1);
   const fabric=gradient(-2,9,tint(cloth,1.38),cloth,tint(cloth,.55));
   // A short, tapered cuff enters from below the sill. Avoid crossing the face.
   if(view==='profile'){
    curve('M-1 2 Q-6 0 -10 -.3 Q-14 -1 -15 2.5 Q-11 6 -3 5Z',fabric,edge,.57);
    curve('M-12 1 Q-10 .5 -6 1.4 M-9 2L-6 2.4',null,'#fff1ae6b',.57)
   }else curve('M-1 2 Q-5 -1 -6 0 Q-8 1 -8 4 L-3 5Z',fabric,edge,.6);
   p.rotate(-.22);
   curve('M-3 1 Q-3 -3 -.8 -3 Q2 -3.5 2.6 -1.5 L2 1 Q2.9 3 .4 3.4 L-2 3Z',gradient(-3,7,'#fff8dd','#d6bc95','#9e6f51'),edge,.55);
   curve('M-2 -1L-1 .4M-.4 -1.4L.1 .2M2 .5Q-.2 .6 .2 2',null,'#97613f',.43);
   curve('M-2.9 2Q-.6 3.3 1 3L.3 4.6L-3.6 3.7Z',hue,edge,.45);
   p.restore()
  }
 }
 // A continuous painted shell, with a narrow reflected sky line.
 function panel(x,y,w,h){
 p.save();p.translate(x,y);p.scale(w/15,h/8);
 curve('M-15 1 Q-15 -8 -6 -8 L6 -8 Q15 -8 15 1 L13 5 Q11 7 0 7 Q-11 7 -13 5Z',gradient(-8,15,tint(hue,1.5),hue,tint(hue,.83),tint(hue,.36),tint(hue,.65)));
 curve('M-13 -3 Q-11 -7 -6 -7 L6 -7 Q10 -7 12 -5',null,'#fff9cdbe',.82);
 if(decal){
 const graphics=[
 '', 'M-14 0 Q-6 4 14 -4 L14 -1 Q1 5 -14 2Z',
 'M-12 -5H-7L-10 4H-14Z M-5 -6H-3L-6 5H-8Z M6 -6H11L8 5H3Z',
 'M-14 -2H14V2H-14Z M-13 3H13V4H-13Z',
 'M-14 -4L-1 0L9 -5L6 -1L14 -3L1 5L3 1L-14 0Z',
 'M-14 -3L-6 2L0 -1L6 2L14 -3L13 1L6 5L0 2L-6 5L-13 1Z',
 'M-14 1L-7 -6L-10 0L3 -5L-4 1L14 -3L-1 4L-9 2L-13 4Z',
 'M-14 -3L-6 0L-4 -7H4L6 0L14 -3V1L6 4H-6L-14 1Z'];
 curve(graphics[decal],accent,null);
 if(decal===7)curve('M-12 -4L-5 -1 M12 -4L5 -1',null,'#fff3ae',.85);
 }
 // Sky band, broken horizon and a moving specular reflection in the paint.
 curve('M-14 -1 Q-11 -8 -3 -7 L7 -7 Q13 -6 14 -1 L10 -2 L9 -1 L7 -2 L2 -.5 L-1 -1 L-8 0Z',gradient(-7,7,'#beddf199','#e5faff1c'),null);
 oval(sunX,-4.3,2.6,.65,'#ffffe7ca',null);
 oval(sunX+3.4,-4.1,.45,.45,'#fffbe8',null);
 curve('M-13 4 Q0 7 13 4',null,'#141528aa',1);
 p.restore()
 }
 // Wrap each visible face around the chassis. Shearing keeps the bumper
 // depth and the wheelbase aligned through a complete turn.
 function digits(label,x,y,limit){
 p.save();p.translate(x,y);
 if(mirror)p.scale(-1,1);
 p.fillText(label,0,0,limit);p.restore()
 }
 function number(x,y,r){
 oval(x,y,r,r,'#fff5d8','#443940',.5);
 p.fillStyle='#262537';p.font='900 '+r*1.36+'px Arial';p.textAlign='center';
 digits(String(id===16?5:variant(id)>=6&&id===1?12:id+1),x,y+r*.49,r*1.65)
 }
 function trim(){
 curve('M-14 4 Q0 7 14 4 L13 6 Q0 9 -13 6Z',gradient(4,4,'#fff6db','#acb3be','#30303f'),edge,.5);
 curve('M-14 2 Q0 5 14 2',null,'#ffe4a6',.55)
 }
 if(s>.16){
 p.save();p.translate(36+14*c,47+14*pitch*s);
 p.transform(s,-pitch*c,0,1,0,0);
 panel(0,0,15,8);trim();
 for(let j=0;j<3;j++){
 curve('M-14 '+(-6+j*3)+' l12 5 l-9 -1 Z','#ffebb2',null);
 curve('M14 '+(-6+j*3)+' l-12 5 l9 -1 Z','#ffebb2',null)
 }
 number(0,-1,5.1);p.restore()
 }
 wheels.slice(2).forEach(tyre);
 // Wheel arch highlights follow each tyre, clear of the rolling tread.
 for(let {x,y} of wheels.slice(2)){
 p.save();p.translate(x,y);
 curve('M-9 -1 Q-10 -12 -2 -12 Q8 -13 9 -2 Q7 -6 2 -7 Q-5 -8 -9 -1Z',gradient(-12,11,tint(hue,1.44),hue,tint(hue,.45)),edge,.65);
 curve('M-8 -4 Q-3 -12 7 -6 Q-2 -10 -8 -3Z',custom?accent:'#ffdf85',null);
 curve('M-5 -9 Q-2 -11 2 -10',null,'#fff4c8c4',.55);
 p.restore()
 }
 if(ac>.16){
 p.save();p.translate(36+(c>0?-21:21)*s,46.5+21*pitch*ac);
 p.transform(ac,pitch*s*Math.sign(c),0,1,0,0);
 panel(0,0,15,8);trim();
 if(c<0){
 curve('M-6 -7.8 L6 -7.8 L4 4 L-4 4Z','#fff2ca',null);
 curve('M-8 -7 L-5 3 M8 -7 L5 3',null,'#ffcb61',.9);
 number(0,-1,4.65)
 }else{
 p.fillStyle=edge;p.fillRect(-5.7,-4,11.4,7.6);p.fillStyle=finish?'#fffae0':'#ffda80';p.fillRect(-5,-3.4,10,6.2);
 p.fillStyle=edge;p.font='900 6.4px Arial';p.textAlign='center';digits(String(id===16?5:variant(id)>=6&&id===1?12:id+1).padStart(2,'0'),0,2,9)
 }
 for(let m of [-1,1]){
 roundel(10.1*m,-.6,3.55,3.5,rim,edge,.52);
 roundel(10.1*m,-.6,2.78,2.78,lamps?['#ffffff',tint(workshop.lamps[lamps],1.4),workshop.lamps[lamps],tint(workshop.lamps[lamps],.4)]:c>0?['#fff9cb','#ff7757','#ee2834','#740e24']:['#ffffff','#fff8cc','#ffbd45','#b66423'],edge,.45);
 if(lamps===1)oval(m*10.1,-.6,1.62,1.62,'#390e25','#fffbcd',.42);
 if(lamps===7){p.save();p.translate(10.1*m,-.6);curve('M0 -2.5L.7 -.8L2.5 0L.7 .8L0 2.5L-.7 .8L-2.5 0L-.7 -.8Z',white,null);p.restore()}
 oval(m*10.1-.65,-1.7,1,.56,'#fff',null)
 }
 p.restore()
 }
 if(c>0)spoiler();
 if(pipes&&c>.16){
 // Twin pipes sit beneath the rear valance, above the tyre contact patch.
 p.save();p.translate(...project(0,-22,54));p.transform(c,pitch*s,0,1,0,0);
 curve('M-12 -2L12 -2L10 1H-10Z','#202130',edge,.4);
 for(let m of [-1,1]){
 let metal=workshop.metals[pipes],wide=pipes>=5?2.7:pipes===4?1.79:2.18;
 for(let x of pipes===4?[6,10]:[8]){
 roundel(m*x,0,wide,wide*.92,['#fff',metal,tint(metal,.44)],edge,.35);
 oval(m*x,0,wide*.68,wide*.58,'#141225',null);
 if(pipes>=5)oval(m*x,.3,1.1,.69,workshop.flames[custom[8]],null)
 }
 curve('M'+(m*4)+' -1v2',null,accent,.8)
 }
 p.restore()
 }
 if(frames.size>=(detail>=4?32:220))frames.delete(frames.keys().next().value);
 frames.set(key,a);return a
}
