// Each pair of lids is registered to its own painted portrait, in 90-unit cells.
// Only bake a cel when its portrait actually blinks. The normal face is untouched.
const sleeves=Array(16),lids=new WeakMap();
const eyeMarks=[
 [49,35,68,32,4,3],[46,38,65,39,5,5],[44.6,34.1,59.2,32.2,4.3,2.2],[45,34,62,31,4,4],
 [50,37,66,35,4,3],[47,37,66,34,4,4],[44,40,63,37,5,5],[43,35,61,33,4,4],
 [53,39,70,37,4,4],[48,36,65,35,4,4],[47,35,64,29,4,3],[44,36,64,36,5,5],
 [46,29,66,29,4,3],[47,40,66,37,5,4],[46,39,66,36,5,4],[44,39,65,35,5,4],
 [48,42,66,40,5,5],[47,39,67,36,5,5],[48,38,66,35,5,5],[48,30,66,28,5,4],
 [49,35,67,34,5,4],[49,37,67,34,5,5],[39,38,58,38,5,4],[38,35,57,35,5,4],
 [38,39,58,38,5,4],[47,39,61,39,3,3]
];
function expression(id,amount){
 const base=driverFace(id);
 if(!amount)return base;
 let variants=lids.get(base);
 if(!variants){variants=[];lids.set(base,variants)}
 if(variants[amount])return variants[amount];
 const v=variant(id),i=v===7?(id===17?25:id===16?24:id===6?23:22):v===6?id===6?21:20:id===16?15+min(3,v)+(v===5?1:0):id;
 const [x,y,u,w,r,h]=eyeMarks[i],tile=surface(270,270),p=tile.getContext('2d');
 p.scale(3,3);p.drawImage(base,0,0,90,90);
 for(let [a,b] of [[x,y],[u,w]]){
  p.save();p.translate(a,b);p.rotate(.5*atan2(w-y,u-x));
  // The coloured lid follows the eye contour, preserving the frames of glasses.
  const fur=id===17,colour=p.createLinearGradient(0,-h,0,h);
  colour.addColorStop(0,fur?'#352923':'#dc9261');
  colour.addColorStop(1,fur?'#181215':'#ffd89e');
  p.beginPath();p.ellipse(0,0,r+.35,h+.22,0,0,tau);p.clip();
  p.fillStyle=colour;p.fillRect(-7,-7,14,14);
  if(amount<3){
   const fraction=1-amount*.32;
   p.drawImage(base,(a-r-1)*base.width/90,(b-h-1)*base.height/90,(r+1)*base.width/45,(h+1)*base.height/45,-r-1,h*.25-(h+1)*fraction,2*r+2,(2*h+2)*fraction)
  }else{
   p.lineWidth=1.26;p.lineCap='round';p.strokeStyle='#48231e';
   p.beginPath();p.moveTo(-r,-.1);p.quadraticCurveTo(0,h*.57,r,-.2);p.stroke()
  }
  p.restore()
 }
 variants[amount]=tile;return tile
}
function blinkFrame(id,time){
 const beat=mod(time+id*1.46,3.6+id%4*.41);
 return beat<.045?1:beat<.078?2:beat<.14?3:beat<.19?2:beat<.235?1:0
}
// Framed portrait performances. Props enter from the bottom edge of the frame.
// Keep the line of the shoulders intact instead of attaching stick limbs.
function idleDriver(id,x,y,height){
 const time=t+id*.37,beat=time*tau,flow=sin(beat*.42),bob=sin(beat*.73);
 let size=id===2?73:83,shift=.7*flow,rise=1.1*flow,tilt=.021*flow;
 g.save();g.translate(x,y);g.scale(height/96,height/96);g.translate(0,-96);
 g.beginPath();g.rect(-60,0,120,96);g.clip();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 let toss=mod(time/2.65,1),pulse=sin(toss*tau*5);
 if(id===17){tilt=.115*flow;shift=3*flow;rise=-3*abs(bob)}
 if(id===2){rise=.65*pulse;tilt=.049*sin(toss*tau)}
 if(id===5){tilt=.06*flow;shift=flow*2.4}
 if(id===10){rise=-2*abs(sin(beat*.75));tilt=-.036}
 if(id===12){shift=2*flow;tilt=.053*flow}
 if(id===15){rise=-abs(bob)*4;shift=4*flow;tilt=.10*flow}
 if(id===13){rise=-5*max(0,bob)**2;tilt=.085*flow}
 function prop(item,px,py,d,age=time,angle=0){
  g.save();g.translate(px,py);g.rotate(angle);
  g.shadowBlur=height*.022;g.shadowOffsetY=height*.011;g.shadowColor='#3f182287';
  icon(item,0,0,d,age);g.restore()
 }
 function sparkle(px,py,phase,col=gold){
  const r=1.5+1.46*sin(phase);
  g.save();g.translate(px,py);g.scale(r,r);
  g.fillStyle=col;g.fill(new Path2D('M0 -1.65 Q.04 -.13 1 0 Q.07 .15 0 1.65 Q-.07 .13 -1 0 Q-.08 -.15 0 -1.65'));g.restore()
 }
 function path(d,c,edge='#512d28',w=.85){
  const q=new Path2D(d);
  if(c){g.fillStyle=c;g.fill(q)}
  if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke(q)}
 }
 // Dad's open palm rolls in and scoops through each catch.
 function catchHand(side,py,roll){
  g.save();g.translate(33*side,py);g.scale(side,1);g.rotate(roll);
  let jersey=g.createLinearGradient(0,0,3,15);
  jersey.addColorStop(0,'#f3e2a9');jersey.addColorStop(.65,'#bdaf73');jersey.addColorStop(1,'#887745');
  path('M-5 6Q0 3 5 5Q7 17 4 25L-15 25Q-8 15 -5 6Z',jersey);
  path('M-4 9L4 7M-5 12L5 10',null,'#807744',.68);
  let skin=g.createLinearGradient(0,-5,0,7);
  skin.addColorStop(0,'#fff2c1');skin.addColorStop(.54,'#ffc180');skin.addColorStop(1,'#d48051');
  path('M-4 7L-6 3Q-10 0 -9 -1Q-8 -2 -6 0L-4 1L-8 -3Q-9 -5 -7 -4L-2 -1Q0 .5 3 -2L5 -5Q7 -6 6 -3L5 1Q5 4 3 6Z',skin);
  path('M-6 0Q-3 3 0 2M-1 5Q2 4 2 2',null,'#aa5c3f',.64);
  path('M-2 1Q0 2 3 0',null,'#fff0b4',1);g.restore()
 }
 if(id===8){
  for(let i=0;i<12;i++){let a=i*tau/12+time*.54;
   line(33*cos(a),48+33*sin(a),41*cos(a),48+41*sin(a),gold,1.45)}
 }
 if(id===11){
  let h=mod(time,2.6)/2.6,ry=111-h*148;
  for(let i=0;i<5;i++)oval(38+sin(i)*2,ry+9+i*3,2+i*.42,3,i%2?gold:'#ff8041');
  prop(11,38,ry,24,time,-.63)
 }
 g.save();g.translate(shift,96-size*.5+rise);g.rotate(tilt);
 g.drawImage(expression(id,blinkFrame(id,time)),-size/2,-size/2,size,size);g.restore();
 switch(id){
 case 17:prop(23,37,84-36*abs(bob),23);break
 case 0:{
  let h=35+4*flow;glow(g,-38,h,19,19,aqua,.54);prop(0,-38,h,25);
  for(let j=0;j<3;j++)box(-43+j*5,52+mod(time*15+j*6,14),2,3,aqua);
  g.save();g.translate(-29,81);g.rotate(-.11);
  path('M-18 -8H18V10H-18Z','#223650','#85cfdf',1.4);
  for(let j=0;j<10;j++)box(-16+j%5*6.7,-5+floor(j/5)*7,5,4,j===floor(mod(time*9,10))?white:aqua);g.restore();break
 }
 case 1:{
  let hop=max(0,sin(beat*.7));prop(1,-36,81-hop*8,33,time*.32,-.15*hop);
  if(hop>.45)for(let j=0;j<3;j++)sparkle(-46+j*11,55-hop*11+3*j,beat+j);break
 }
 case 2:{
  catchHand(-1,78-2*pulse,.12*pulse);catchHand(1,78+2*pulse,-.12*pulse);
  // Five red balls travel clockwise, high left to right and low on the return.
  for(let i=0;i<5;i++){
   let f=mod(toss+i/5,1),a=f<.8?f/.8:(f-.8)/.2;
   let bx=f<.8?-33*cos(Math.PI*a):33-66*a;
   let by=f<.8?71-61*sin(Math.PI*a):71+12*sin(Math.PI*a);
   prop(2,bx,by,18,time*.57+i*.12)
  }break
 }
 case 3:{
  g.save();g.translate(-34,91);g.rotate(.19*flow);
  path('M-2 8L-2 -34L2 -34L2 8Z','#63afbd','#192442',1);
  prop(3,0,-43,31,time,-.81);g.restore();
  for(let j=0;j<4;j++)oval(-47+j*3,87-mod(time*22+j*12,33),1.8,2,aqua);break
 }
 case 4:{
  let h=79+2*flow;
  oval(-24,h+11,23,4,ink);oval(-24,h+10,22,3,white);
  prop(4,-24,h,32);sparkle(-7,h-12,beat);sparkle(-39,h-17,beat+2);break
 }
 case 5:{
  let px=-24+flow*4,py=78+abs(flow)*2;
  prop(5,px,py,38,time*.15,-.72+.19*flow);
  for(let j=0;j<2;j++){g.save();g.translate(px-10+14*j,47+flow*6-j*7);g.scale(.85,.85);
  path('M0 5C-10 -2 -3 -6 0 -2C3 -6 10 -2 0 5','#f96462','#a63845');g.restore()}break
 }
 case 6:{
  let u=mod(time*.72,1),h=79-54*4*u*(1-u);
  prop(6,-38,h,27,u*tau*2/11.4,-.23);
  if(h<45)sparkle(-49,h+6,beat);break
 }
 case 7:{
  path('M-49 76L-21 76L-24 95L-46 95Z',red);box(-46,81,22,3,gold);
  for(let j=0;j<3;j++){let u=mod(time*.76+j/3,1);
   prop(7,-35-10*sin(Math.PI*u),77-38*4*u*(1-u),17,time*.48+j)}
  break
 }
 case 8:{
  let py=67+flow*5;glow(g,-34,py,25,25,'#ffb928',.53);prop(8,-34,py,29,time*.26);
  for(let j=0;j<5;j++)sparkle(-34+17*cos(j*1.26+time),py+17*sin(j*1.26+time),beat+j);break
 }
 case 9:{
  let u=mod(time*.51,1),h=80-5*abs(sin(Math.PI*u));
  prop(9,-28,h,35,time,.11*flow);
  for(let j=0;j<2;j++){let a=u*tau+j*Math.PI;sparkle(-28+21*cos(a),h+12*sin(a),a*2)}
  break
 }
 case 10:{
  let u=mod(time*1.5,1),h=82-41*4*u*(1-u);
  oval(-37,94,10,1.6,ink);prop(10,-37,h,26,time*.36);break
 }
 case 12:{
  let u=mod(time*.39,1);prop(12,74-148*u,79-13*abs(sin(u*Math.PI*6)),26,time,.16*bob);break
 }
 case 13:{
  // A silk ribbon traces a tumbling loop around Anna without spinning the portrait.
  for(let i=0;i<34;i++){
   let a=time*2.6+i*.126,b=a+.126;
   let p=v=>[43*cos(v),49+42*sin(v)];
   g.globalAlpha=i/34;line(...p(a),...p(b),i%5===0?white:pinkLight,1+i*.073);
   if(i%5===0)sparkle(...p(a),beat+i)
  }g.globalAlpha=1;break
 }
 case 14:{
  let u=(1-cos(beat*.75))/2,h=78-9*sin(u*Math.PI);
  prop(14,-35+70*u,h,26,time*.27);break
 }
 case 16:{
  const r=beat*.58;
  sparkle(-38,30+flow*9,r);sparkle(37,34-bob*7,r+1);
  if(bessicaAge()>=3)prop(6,-37,65+7*flow,24,r);break
 }
 case 15:
  for(let s of [-1,1])prop(15,s*41,38+11*s*flow,23,time,.23*flow);
  break
 }
 g.restore()
}
