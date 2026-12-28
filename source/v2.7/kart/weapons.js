function nearDriver(s,r){return abs(gap(s,me.s))<r||split.active&&abs(gap(s,cars[1].s))<r}
// Each football cel is a shaded prolate ellipsoid. Spin around the transverse
// axis so the nose tips toward the camera, then the opposite nose comes up.
const gearFrames=new Map();
function dropPunt(frame,scarlet=false){
 const a=surface(64,64),p=a.getContext('2d'),im=p.createImageData(64,64);
 const label=surface(46,12),l=label.getContext('2d');
 l.fillStyle=white;l.font='bold 10px monospace';l.fillText('SHERRIN',2,10);
 const print=l.getImageData(0,0,46,12).data;
 let theta=frame*tau/32,s=sin(theta),c=cos(theta),r=19,h=29;
 let A=c*c/(r*r)+s*s/(h*h);
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){
 let x=i-31.5,y=j-31.5;
 let B=y*s*c*(1/(r*r)-1/(h*h)),C=(x*x+s*s*y*y)/(r*r)+c*c*y*y/(h*h)-1;
 let disc=B*B-A*C;if(disc<0)continue;
 let z=(Math.sqrt(disc)-B)/A,u=(c*y-s*z)/h,v=(s*y+c*z)/r;
 let angle=atan2(x/r,v)+.31,lon=mod(angle+Math.PI/2,Math.PI)-Math.PI/2;
 let nx=x/(r*r),ny=c*u/h+s*v/r,nz=-s*u/h+c*v/r,n=hypot(nx,ny,nz);
 let diffuse=clamp((-.42*nx-.65*ny+.63*nz)/n,0,1);
 let shine=62*Math.pow(max(0,(-.28*nx-.41*ny+.865*nz)/n),34);
 let grain=sin(i*9+j*7)*4;
 let color=scarlet?[186+66*diffuse,19+30*diffuse,29+22*diffuse]:[255+36*diffuse,185+56*diffuse,5+17*diffuse];
 if(abs(cos(2*angle))<.052||abs(u)>.992)color=scarlet?[87,10,25]:[159,72,9];
 // Red printed oval and contrasting leather lacing on the opposite panel.
 if((lon/.42)**2+(u/.66)**2<1)color=scarlet?[111,8,25]:[218,36,26];
 let tx=floor(23+u*36),ty=floor(6-lon*24);
 if(tx>=0&&tx<46&&ty>=0&&ty<12&&print[(ty*46+tx)*4+3]>95)color=[255,249,214];
 let lace=mod(angle,Math.PI)-Math.PI/2;
 if(abs(u)<.36&&abs(lace)<.17){
 if(abs(lace)<.04)color=[87,47,21];
 if(mod(u+.36,.1)<.052)color=[255,254,222]
 }
 if(nz/n<.31)color=[70,34,18];
 let k=(j*64+i)*4;
 for(let d=0;d<3;d++)im.data[k+d]=color[d]*(.79+.27*diffuse)+shine+grain;
 im.data[k+3]=255
 }
 p.putImageData(im,0,0);return a
}
// Spin the artwork in the disc plane before projecting it. The lower lip
// and the highlights belong to the viewing angle and never tumble.
function ricochetDisc(x,y,size,age,flightBank=null){
 g.save();g.translate(x,y);g.scale(size/64,size/64);
 g.rotate(flightBank===null?-.36:flightBank);
 const pitch=flightBank===null?.62:.34+.045*sin(age*9);
 oval(0,3,30,30*pitch+1,'#672335');
 oval(0,2,29,29*pitch+1,'#df371f');
 g.scale(1,pitch);
 const plastic=g.createLinearGradient(0,-30,0,30);
 plastic.addColorStop(0,'#fff788');plastic.addColorStop(.23,'#ff9b27');plastic.addColorStop(1,'#ec3217');
 oval(0,0,30,30,plastic);oval(0,0,25,25,'#af301e');oval(0,1,24,24,plastic);
 g.save();g.rotate(age*8);
 for(let i=0;i<3;i++){
 g.rotate(tau/3);g.fillStyle='#fff5aa';g.fill(discFlash);
 }
 g.restore();
 oval(0,0,6,6,'#eb4b16');oval(-1,-1,4,4,'#fff68f');
 g.beginPath();g.arc(0,0,27,3.36,5.14);g.strokeStyle='#fffbd7';g.lineWidth=1.8;g.stroke();g.restore()
}
const discFlash=new Path2D('M-3 -8Q-15 -18 1 -22Q-8 -16 7 -10L3 -5Z');
const redFrames=new Map();
function redFrame(f){
 if(!redFrames.has(f))redFrames.set(f,dropPunt(f,true));
 return redFrames.get(f)
}
function icon(id,x,y,size,age=t){
 if(id===24){
  g.save();g.translate(x,y);g.rotate(.62);
  g.drawImage(redFrame(0),-size/2,-size/2,size,size);g.restore();return
 }
 if(id===23){g.drawImage(img.tennis,x-size/2,y-size/2,size,size);return}
 if(id===22){glow(g,x,y,size*.77,size*.77,'#ef447e');star(x,y,size*.48);return}
 if(id===17)return ricochetDisc(x,y,size,age);
 let a=img['gear'+id];if(!a)return;
 g.save();g.translate(x,y);
 if(id===6)g.rotate(age*11.4);
 else if([2,7,10,14].includes(id))g.rotate(age*6);
 else if([0,5,12,15,21].includes(id))g.rotate(sin(age*6)*.13);
 g.drawImage(a,-size/2,-size/2,size,size);g.restore()
}
function flight(q,a=q.age){
 let id=q.id;
 if(id===6)return 7+(q.dip??1)*(3+16*max(0,1-((a-.24)/.34)**2)+4*abs(sin(7*a)));
 if(id===24){
  const u=mod(a*2.45+.12,1);
  return 6+4*u*(1-u)*13
 }
 if(id===19)return 0;
 if(id===4)return 4+10*max(0,1-a/.51);
 if(id===1)return 8+abs(sin(a*12))*2;
 if(id===12)return 6+3*abs(sin(a*13));
 if(id===17)return 6+sin(a*7);
 if(id===9)return 9+4*sin(a*6);
 if(id===7)return 5+9*abs(sin(a*7+q.phase));
 let u=mod(a*(id===10?2.8:id===5?2.1:1.6)+q.phase,1);
 return 5+(id===2?8:15)*4*u*(1-u)
}
function projectile(q,x,y,k){
 let id=q.id,h=flight(q),w=({1:18,2:10,4:14,5:14,6:16,7:8,9:15,10:15,12:15,14:14,17:16,19:25,24:17})[id];
 oval(x,y,k*w*.45,k*1.45,'#080f235e');
 y-=h*k;
 if(id!==19)glow(g,x,y,w*k*.95,w*k*.9,hues[id],.35);
 g.save();g.translate(round(x),round(y));
 if(id===6)g.rotate(-.21+.07*sin(q.age*8));
 if(id===1||id===9||id===12)g.rotate(.18*sin(q.age*13));
 if(id===5)g.rotate(.3*sin(q.age*7));
 if(id===6){
 let f=mod(floor(q.age*58),32);
 if(!gearFrames.has(f))gearFrames.set(f,dropPunt(f));
 g.drawImage(gearFrames.get(f),-k*w/2,-k*w/2,k*w,k*w)
 }else if(id===24){
  g.rotate(.18);
  g.drawImage(redFrame(floor(q.age*72)%32),-k*w/2,-k*w/2,k*w,k*w)
 }else if(id===17)ricochetDisc(0,0,k*w,q.age,q.dx*.0018);
 else icon(id,0,0,k*w,q.age);
 g.restore()
}
function comet(o,x,y,k){
 let {id,j,h}=o,d=(1-j/9)*k;
 if(id===6&&j<3)return;
 g.save();g.globalAlpha=(1-j/9)*.66;y-=h*k;
 if(id===9||id===14||id===17){
 for(let s of [-1,1])oval(x+s*2*k,y+sin(j+t*14)*k,2*d,d,s>0?white:hues[id])
 }else if(id===12){oval(x+k*sin(j*7),y,k,2*k,white)}
 else if(id===6)star(x,y,1.65*d);
 else if(id===7)box(x,y,d*2,d*2,gold);
 else{oval(x,y,3*d,2*d,hues[id]);oval(x,y,1.5*d,d,white)}
 g.restore()
}
function advanceShots(dt){
 for(let q of shots){
 let id=q.id;
 q.life-=dt;q.age+=dt;
 if([6,9,14].includes(id)){
 let near=cars.filter(c=>!c.done&&!q.seen.includes(c)&&gap(c.s,q.s)>0).sort((a,b)=>gap(a.s,q.s)-gap(b.s,q.s))[0];
 if(id===6)q.dip=near?clamp((gap(near.s,q.s)-8)/45,0,1):1;
 if(near)q.dx=clamp((near.x-q.x)*10,-164,164)
 }
 if(id===19&&q.age>.42)q.v=0;
 if(id===4&&q.age>.51)q.dx=q.v=0;
 if(id===6)q.v=min(335,211+q.age*345);
 if(id===12)q.dx=q.launch*.64+87*cos(q.age*9+q.phase*tau);
 if(id===1)q.dx=sin(q.age*6)*78;
 if(id===24&&floor(q.age*2.45+.12)>floor((q.age-dt)*2.45+.12)&&nearDriver(q.s,210))
  playTake(98,.47,.96+rand(.1));
 if(id===10&&floor(q.age*2.8)>floor((q.age-dt)*2.8)&&nearDriver(q.s,190))playTake(99,.43,.96+rand(.1));
 if(q.age>=q.nextTrail){
 q.trail.unshift({s:q.s,x:q.x,h:flight(q)});
 if(q.trail.length>8)q.trail.pop();
 q.nextTrail=q.age+.016
 }
 q.s+=q.v*dt;q.x+=q.dx*dt;
 if(abs(q.x)>65){
 q.x=clamp(q.x,-65,65);q.dx*=-1;
 if(id===17){burst(q,gold,7);if(q.owner.player)playTake(111,.25,1+rand(.12))}
 }
 for(let c of cars)if(!c.done&&!q.seen.includes(c)&&abs(gap(c.s,q.s))<12&&abs(c.x-q.x)<(id===1?16:id===19?14:11)){
 if(id===19&&c.hop&&jump(c)>.09){q.seen.push(c);continue}
 hit(c,q.owner,id===4?.86:id===7?.34:id===6?.72:.58,id);q.seen.push(c);
 if(id===14&&q.seen.length===2){q.v=349;q.phase=-q.age*1.6;if(q.owner.player)playTake(124,.4,1.15)}
 else if(id!==10){q.life=0;break}
 }
 }
}
function sweep(c,id){
 let radius=id===3?106:id===15?145:165;
 rings.push({c,id,life:.65,radius,s:c.s,x:c.x,seen:[c]})
}
function waveStep(dt){
 for(let r of rings){
 r.life-=dt;
 let radius=r.radius*min(1,(.65-r.life)/.36);
 for(let c of cars)if(!r.seen.includes(c)&&hypot(gap(c.s,r.s),c.x-r.x)<=radius+6){
 r.seen.push(c);hit(c,r.c,r.id===3?.55:r.id===15?.9:.74,r.id)
 }
 }
}
function waveArt(r){
 let age=.65-r.life,R=r.radius*min(1,age/.36);
 g.save();g.globalAlpha=min(1,r.life*3.5);
 let before,u=pos(me.s,me.x),dir=cameraAngle();
 for(let j=0;j<=64;j++){
 let a=tau*j/64,d=R+(r.id===20&&j%2?6:0);
 let v=pos(r.s+d*cos(a),r.x+d*sin(a));
 let z=48+(v.x-u.x)*cos(dir)+(v.y-u.y)*sin(dir);
 if(z<19){before=null;continue}
 let k=F/z,x=320+((v.y-u.y)*cos(dir)-(v.x-u.x)*sin(dir))*k,y=horizon+(r.id===20&&j%2?23:28)*k;
 let color=r.id===15?['#ff4a96','#a683ff',aqua,gold][floor(j/4)%4]:hues[r.id];
 if(before){line(...before,x,y,color,min(7,k*2));line(...before,x,y,white,min(2,k))}
 if(j%4===0&&x>-35&&x<675){
 if(r.id===15)icon(15,x,y-8*k,min(36,10*k));
 else if(r.id===20)icon(20,x,y-5*k,min(27,8*k));
 else oval(x,y-abs(sin(age*7+j))*12*k,k,2*k,aqua)
 }
 before=[x,y]
 }
 g.restore()
}
function powerAura(c){
 let id=c.id;
 if(c.guard){
 oval(0,-7,11,11,'#5accff37');
 g.lineWidth=.6;g.strokeStyle=aqua;g.stroke();g.beginPath();g.arc(0,-7,10,3.72,4.63);g.strokeStyle=white;g.stroke()
 }
 if(id===17&&c.magnet&&c.boost)icon(23,9*sin(t*6),-17-abs(4*sin(t*9)),5);
 if(c.magnet)for(let j=0;j<10;j++){
 let a=t*5+j*2.4,r=19-mod(t*19+j*4,14);
 line(cos(a)*r,-4+sin(a)*r*.45,cos(a)*(r-4),-4+sin(a)*(r-4)*.45,j%2?pinkLight:white,.55)
 }
 if(c.sun>0){
 glow(g,0,-7,17,18,'#ffbe27',.45);
 for(let i=0;i<12;i++){let a=t*3+i*tau/12;line(cos(a)*10,-7+sin(a)*10,cos(a)*12,-7+sin(a)*12,gold,.8)}
 }
 if(c.skill&&id===0){
 for(let s of [-1,1])for(let j=0;j<4;j++){
 let y=-16+mod(t*14+j*5,20);
 line(10*s,y,12*s,y-2,aqua,.6);line(12*s,y-2,12*s,y-5,aqua,.6);oval(12*s,y-5,.8,.8,white)
 }}
 if(c.skill&&id===13)for(let j=0;j<9;j++)star(12*cos(t*6+j*.7),-7+12*sin(t*6+j*.7),1.35);
 if(c.skill&&id===11)for(let s of [-1,1]){glow(g,s*6,0,4,9,'#ff7516');icon(11,s*7,-4,8)}
 if(c.turbo>0)for(let j=0;j<3;j++){
 let y=mod(t*18+j*3,9);
 for(let s of [-1,1])line(s*4,y,0,y-2,j%2?aqua:gold,.6)
 }
}
const pinkLight='#ff82ef';
function statusArt(c){
 if(c.wrapped)icon(9,0,-8,19);
 if(c.spin&&c.struck!=null){
 let id=c.struck;
 if(id===19)for(let s of [-1,1])oval(s*6,-1,4,1.5,'#1c123a');
 if(id===4)for(let s=-2;s<=2;s++)oval(s*2,-11+sin(s)*2,2,2,white);
 for(let j=0;j<3;j++){
 let a=j*tau/3+t*8;
 icon(id,cos(a)*8,-17+sin(a)*2,5)
 }
 }
 let r=rings.find(v=>v.c===c&&v.id===3);
 if(r){
 let a=(.65-r.life)*8-1;
 let x=14*sin(a),y=-10-9*cos(a);
 line(0,-6,x,y,ink,1.5);line(0,-6,x,y,aqua,.7);
 g.save();g.translate(x,y);g.rotate(a-.74);icon(3,0,0,13);g.restore()
 }
}
