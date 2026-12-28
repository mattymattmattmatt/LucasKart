// Bold, arched hand lettering. Draw the entire outline into a padded atlas.
// All places that use the wordmark sample the same uncropped graphic.
let marquee;
function buildMarquee(){
 const a=surface(2040,600),p=a.getContext('2d');
 p.scale(3,3);p.translate(40,19);p.lineJoin=p.lineCap='round';
 const ink='#0c1031';
 const lowerA='M3 -65 Q15 -74 32 -74 Q59 -74 59 -49 L59 0 H37 L36 -7 Q30 2 17 2 C-8 2 -10 -43 23 -44 L35 -45 C36 -56 18 -55 6 -46 Z M35 -30 C16 -33 18 -13 29 -17 Q35 -19 35 -30Z';
 const glyphs=[
 [55,65,114,'#ff7365','#fa3438','#c50e28','M0 0 V-114 H32 V-29 H64 V0Z'],
 [123,59,73,'#ffc278','#ff8639','#e94a20','M0 -73 H25 V-28 C25 -16 35 -17 35 -30 V-73 H59 V0 H37 L36 -7 C24 8 0 5 0 -20Z'],
 [187,49,74,'#fff48a','#ffbf29','#f18a10','M48 -69 L45 -46 C18 -66 17 -6 45 -25 L49 -4 C-17 30 -17 -103 48 -69Z'],
 [239,59,74,'#fff586','#ffc531','#f19411',lowerA],
 [303,52,74,'#c8f76a','#81cc41','#479830','M48 -68 L44 -49 C21 -61 19 -49 31 -46 C68 -33 53 17 0 -3 L4 -24 C25 -12 34 -22 18 -28 C-17 -41 0 -91 48 -68Z'],
 [358,71,100,'#83ecff','#24b9fa','#1276d3','M0 0 V-100 H29 V-65 L46 -100 H77 L49 -52 L74 0 H42 L29 -34 V0Z'],
 [431,59,73,'#8cddff','#379df7','#2552c6',lowerA],
 [494,44,73,'#c5a5ff','#9565da','#5a38a2','M0 -72 H23 L24 -60 Q31 -76 46 -74 L44 -46 Q25 -48 25 -29 V0 H0Z'],
 [539,44,91,'#d5aaff','#975bd6','#563299','M7 -91 H32 V-72 H44 V-51 H32 V-27 Q32 -19 44 -23 V-2 Q7 11 7 -19 V-51 H-2 V-72 H7Z']
 ];
 const letters=glyphs.map(([x,w,h,hi,mid,low,path])=>{
  const u=52+(x-55)*.93,d=u+w*.465-300;
  return {x:u,y:104+.00052*d*d-.011*d,slope:.00104*d-.011,h,hi,mid,low,path:new Path2D(path)}
 });
 const sweep=new Path2D('M53 144 Q292 87 546 139');
 const bolt=new Path2D('M56 98L-10 74L16 104L-5 102L53 144L33 115L59 119Z');
 function line(path,width,color){p.strokeStyle=color;p.lineWidth=width;p.stroke(path)}
 function gradient(y,h,stops){
  let r=p.createLinearGradient(0,y,0,y+h);
  for(let [f,c] of stops)r.addColorStop(f,c);
  return r
 }
 function twins(fn){
  for(let side of [0,1]){
   p.save();if(side){p.translate(600,-5);p.scale(-1,1)}
   fn();p.restore()
  }
 }
 function type(y,w,color){
  for(let q of letters){
   p.save();p.translate(q.x,q.y+y-q.slope*14);p.transform(.93,q.slope*.93,-.073,1,0,0);
   if(w)line(q.path,w,color);
   p.fillStyle=color||gradient(-q.h,q.h,[[0,'#fffbd8'],[.06,q.hi],[.32,q.mid],[.65,q.mid],[1,q.low]]);
   p.fill(q.path,'evenodd');
   if(!color){
    p.clip(q.path,'evenodd');
    line(q.path,4.4,gradient(-q.h,q.h,[[0,'#ffffee'],[.45,'#ffeabe61'],[1,'#4610388e']]));
    p.translate(1.3,2.2);line(q.path,1.6,'#fff3b84d');
    p.fillStyle='#ffffff22';p.beginPath();p.moveTo(-10,-145);p.lineTo(90,-145);p.lineTo(90,-q.h*.72);p.lineTo(-10,-q.h*.44);p.fill()
   }p.restore()
  }
 }
 function base(y,w,col){
  p.save();p.translate(0,y);line(sweep,w+7,col);
  twins(()=>{line(bolt,w-1,col);p.fillStyle=col;p.fill(bolt)});
  type(0,w,col);p.restore()
 }
 base(9,24,ink);base(6,24,'#381a51');base(2,24,ink);
 base(0,22,'#fff8d8');base(0,16,ink);
 line(sweep,9,'#b62824');line(sweep,5,'#ff9b17');
 p.save();p.translate(0,-1.6);line(sweep,2.1,'#fff695');p.restore();
 twins(()=>{
  p.fillStyle=gradient(75,64,[[0,'#fffb99'],[.5,'#ffc224'],[1,'#ee5618']]);p.fill(bolt);
  line(bolt,1,'#fff77f');
  p.fillStyle='#fffbca';p.fill(new Path2D('M-9 75L54 98L51 104L7 84Z'))
 });
 for(let i=8;i>=2;i-=2)type(i,6,ink);
 type(5,1,'#631849');type(0,5.8,ink);type(0,0,null);
 return a
}
