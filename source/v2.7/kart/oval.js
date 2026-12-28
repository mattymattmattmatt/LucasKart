// The race ribbon sits just inside the north-south AFL boundary.
const studioWidth=4096,stadium=document.createElement('canvas');
let ovalMap;
function crowdArt(){
 stadium.width=studioWidth;stadium.height=164;
 const p=stadium.getContext('2d');
 for(let [x,w,row] of [[0,554,0],[554,940,1],[1494,1030,0],[2524,1018,0],[3542,554,0]]){
 p.drawImage(img.grandstand,0,row*362+2,2172,352,x,0,w,164)
 }
 p.fillStyle='#fcefb7';p.textAlign='center';p.font='bold 8px Georgia';
 p.fillText('LU     15',1027,75);p.fillText('HARRY   15',1027,88);
 const a=surface(512,119);a.getContext('2d').drawImage(stadium,535,0,1080,164,0,0,512,119);img.sky14=a
}
function turf(ctx){
 const d=10,x=1024,y=1024,rx=61.5*d,ry=83.5*d;
 ctx.setLineDash([]);ctx.fillStyle='#1d6949';ctx.fillRect(0,0,N,N);
 ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx+38,ry+38,0,0,tau);ctx.clip();
 for(let i=-9;i<9;i++){ctx.fillStyle=i%2?'#45964f':'#529f52';ctx.fillRect(0,y+i*100,N,100)}
 ctx.strokeStyle='#f2ffe5';ctx.lineWidth=5;
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);ctx.stroke();
 ctx.strokeRect(x-250,y-250,500,500);
 for(let size of [15,50]){ctx.beginPath();ctx.arc(x,y,size,0,tau);ctx.stroke()}
 ctx.fillStyle=white;ctx.fillRect(x-50,y-2,100,4);
 for(let dir of [-1,1]){
 let gy=y+dir*ry;
 ctx.strokeRect(x-32,gy,64,-dir*90);
 ctx.beginPath();ctx.arc(x,gy,500,0,tau);ctx.stroke();
 for(let side of [-1,1]){
 ctx.fillStyle=white;ctx.font='bold 43px monospace';ctx.fillText('50',x+side*345-25,gy-dir*397);
 for(let j of [32,96])scenery.push({x:x+j*side,y:gy,kind:'goal',h:j===32?150:98})
 }
 }
 ctx.restore();
 ovalMap=document.createElement('canvas');ovalMap.width=ovalMap.height=640;ovalMap.getContext('2d').drawImage(ctx.canvas,0,0,640,640);
 // Low impact edge stripes leave the footy markings and centre square visible.
 for(let offset of [-66,66]){
 ctx.strokeStyle=offset<0?gold:white;ctx.lineWidth=5;ctx.setLineDash([22,10]);ctx.beginPath();
 for(let s=0;s<L;s+=4){let p=pos(s,offset);ctx.lineTo(p.x,p.y)}ctx.closePath();ctx.stroke()
 }
 ctx.setLineDash([])
}
function bowl(cx,cy,dx,dy){
 // Intersect each view ray with the ellipse around the pitch. The northern
 // scoreboard and southern stand stay fixed as the camera follows the kart.
 let x=(cx-1024)/690,y=(cy-1024)/916;
 const crop=split.active?126:0;
 for(let i=crop;i<W-crop;i+=2){
 let u=(i-320)/F,v=(dx-dy*u)/690,w=(dy+dx*u)/916;
 let a=v*v+w*w,b=x*v+y*w,dist=(-b+Math.sqrt(b*b-a*(x*x+y*y-1)))/a;
 let angle=mod(atan2(-(y+dist*w),-(x+dist*v)),tau);
 let bottom=horizon+F*29/dist,h=max(bottom,clamp(162*F/dist,108,250));
 g.drawImage(stadium,floor(angle*4096/tau),0,1,164,i,round(bottom-h),2,ceilSafe(h))
 }
}
function ceilSafe(n){return Math.ceil(n)+1}
function ovalIntro(){
 if(!ovalMap)track();
 g.drawImage(stadium,405,0,1260,164,0,0,640,150);box(0,150,W,210,'#12503d');
 panel(13,12,614,336,'#0c1e3bea',gold);
 g.drawImage(ovalMap,98,0,444,640,54,29,211,304);
 text('THE HILL   /   NORTH',159,36,9,gold);text('RIVERBANK STAND',159,319,9,white);
 for(let y of [57,305])for(let d of [-14,-5,5,14])box(159+d,y-3,2,7,white);
 text('ADELAIDE OVAL',450,59,20,gold);text(['BRISBANE DEBUT','TWO BRISBANE LIONS','LIONS AFLW'][campaign],450,94,12,aqua);
 wrap(campaign===2?'The Lions girls are waiting in the tunnel. Get ahead of BOTH brothers to play the exhibition.':campaign===1?'Two brothers in Lions colours. Harry wears number 12, Lu wears number 7. The whole family is here.':'The stands are packed. Harry rolls up beside Lucas before his first AFL game for Brisbane.',315,132,270,11);
 wrap("Collect a red footy with an empty slot. Line up a rival and kick it straight down the track.",315,205,268,11);
 button(322,282,256,41,['RACE HARRY   >>','RACE LU   >>','RACE THE BOYS   >>'][campaign],start)
}
