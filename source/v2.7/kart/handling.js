// Speeds are track units per second, angles in radians relative to the road.
// The front wheels turn the chassis. Grip determines when travel follows it.
const topSpeed=191,boostSpeed=244,hopTime=.19;
// One integer scale for speed, engine pitch and the displayed percentage.
const coinTenths=3;
const coinMultiplier=(c=me)=>1+c.run.total*coinTenths/1000;
const coinBonus=(c=me)=>'+'+(c.run.total*coinTenths/10)+'%';
const follow=(from,to,rate,dt)=>from+(to-from)*(-Math.expm1(-rate*dt));
function wrapAngle(angle){return mod(angle+Math.PI,tau)-Math.PI}
function tangent(s){
 let a=at(s).a;
 return a+wrapAngle(at(s+1).a-a)*(s-floor(s))
}
function resetHandling(c){
 c.nose=c.yaw=c.camera=c.wheel=c.slide=c.drift=c.hop=0;
 c.marks=[];c.skidding=false;c.shifted=false;c.heading=tangent(c.s);c.velocity=c.heading;c.steerTime=0
}
function speedStep(c,dt,human,assist,brake,gas,off){
 const pace=split.active?(cars[0].s+cars[1].s)/2:me.s;
 let target=human?topSpeed*coinMultiplier(c):c.top*(topSpeed/177)+clamp((pace-c.s)*.018,-3,6);
 const gasAxis=human?padGas(c):0;
 if(human&&!auto&&!assist&&gasAxis>.08&&!pressed(0,c)&&(split.active||!down('ArrowUp','KeyW')))target*=.4+.6*gasAxis;
 if(c.boost>0)target=assist?255:boostSpeed;
 else if(off&&!c.air)target*=.60;
 if(brake||!gas)target=0;
 if(c.spin)target=32;
 // Strong pull off the grid and after hits. Let the engine run out near redline.
 let accel=c.boost?335:183-99*min(1,c.v/topSpeed);
 let decel=brake?335:c.spin?207:off?176:!gas?72:126;
 c.v+=clamp(target-c.v,-dt*decel,dt*accel)
}
function drive(c,dt,input,brake,off){
 let speed=min(1,c.v/topSpeed),moving=min(1,c.v/62);
 let shift=pressed(5,c)||(!split.active&&(down('ShiftLeft','ShiftRight')||driftTap>0));
 let steer=abs(input)<.028?0:input;
 c.hop=max(0,c.hop-dt);
 if(shift&&!c.shifted&&!c.air&&!c.spin&&c.v>54){
 c.hop=hopTime;
 raceCue('hop')
 }
 c.shifted=shift;
 if(c.spin){
 c.wheel=c.slide=c.hop=c.drift=0;
 driftTap=0
 }
 // Set the slide direction on entry. Opposite lock opens the arc without
 // flipping the kart to the other side. Releasing restores rear grip.
 if(!c.slide&&shift&&abs(steer)>.09&&c.v>64&&!c.spin&&!c.air)c.slide=Math.sign(steer);
 if(c.slide&&(!shift||brake||c.v<52)){
 if(c.drift>.78&&!brake&&!off){
 c.run.stats.drifts++;c.boost=max(c.boost,.78);
 raceCue('pad')
 }
 c.slide=c.drift=0
 }
 if(c.slide){
 let charge=c.drift;
 c.drift=min(1,c.drift+dt*(off?.4:1.38));
 if(charge<=.78&&c.drift>.78)raceCue('charged')
 }
 // A short digital input should move the steering sprite on the very first frame.
 let previous=c.wheel;
 c.wheel=c.spin?0:steer;
 // Heading and momentum are world angles. Only steering input rotates
 // the body. Road direction is used solely to project travel onto the track.
 if(previous*input<=0)c.steerTime=0;
 c.steerTime=steer?min(.25,c.steerTime+dt):0;
 let rate=(c.slide?2.05:1.56)*(.63+.37*c.steerTime/.25);
 let movingTurn=min(1,c.v/40);
 c.heading=wrapAngle(c.heading+steer*rate*movingTurn*(c.air?.55:1)*dt);
 let slip=wrapAngle(c.heading-c.velocity);
 c.velocity=wrapAngle(c.heading-slip*Math.exp(-dt*(c.slide?5.4:c.air?7:23)));
 let angle=tangent(c.s),travel=wrapAngle(c.velocity-angle);
 let curve=wrapAngle(tangent(c.s+14)-tangent(c.s-14))/28;
 let next=c.x+sin(travel)*c.v*dt;
 let wall=abs(next)>81;
 c.x=clamp(next,-81,81);
 if(wall)c.v=min(c.v,48);
 c.s+=dt*c.v*max(0,cos(travel))/clamp(1-curve*c.x,.6,1.5);
 let road=tangent(c.s);
 c.nose=wrapAngle(c.heading-road);
 c.yaw=wrapAngle(c.velocity-road);
 c.camera=c.yaw
}
function chassisAngle(c){
 return c.nose+(c.slide?.19:.27)*c.wheel*min(1,c.v/54)+c.slide*.38
}
function cameraAngle(){return tangent(me.s)+me.camera}

// Lay down short paired skid marks in world space. They stay on the road
// while the camera swings around a sliding kart.
function markTyres(c,braking){
 c.skidding=!c.air&&!c.hop&&c.v>45&&(c.slide||braking);
 let marks=c.marks;
 if(c.skidding){
 let prev=marks[marks.length-1];
 if(prev&&clock-prev.when<.013)return;
 let p=pos(c.s,c.x),a=tangent(c.s)+chassisAngle(c);
 marks.push({x:p.x-4*cos(a),y:p.y-4*sin(a),dx:5.3*sin(a),dy:-5.3*cos(a),when:clock})
 }
 while(marks.length&&clock-marks[0].when>.42)marks.shift()
}
function skidMarks(cx,cy,dx,dy){
 if(me.marks.length<2)return;
 g.save();g.lineCap='round';
 for(let side of [-1,1]){
 let last=null;
 for(let m of me.marks){
 let x=m.x+side*m.dx-cx,y=m.y+side*m.dy-cy,z=x*dx+y*dy;
 if(z<30){last=null;continue}
 let scale=F/z,u=320+(y*dx-x*dy)*scale,v=horizon+29*scale;
 if(last&&m.when-last.when<.04){
 g.globalAlpha=.38*(1-(clock-m.when)/.42);
 line(last.u,last.v,u,v,ink,scale*1.42)
 }
 last={u,v,when:m.when}
 }
 }
 g.restore()
}

// Look through the corner before committing to a lane. Steering changes are
// rate limited, so passing a pickup or another kart cannot snap the chassis.
function driveOpponent(c,dt){
 const bend=wrapAngle(tangent(c.s+98)-tangent(c.s+15));
 let target=c.lane*.84+10*sin(clock*.92+c.id*11)+clamp(bend*34,-21,21);
 let near=160;
 if(c.lineSkill)for(let p of c.lineSkill){
 let d=gap(p.s,c.s);
 if(d>0&&d<near){near=d;target=p.x}
 }
 if(!c.hold&&near===160){
 let score=Infinity;
 for(let b of boxes){
 let d=gap(b.s,c.s),cost=abs(b.x-target);
 if(d>0&&d<126&&cost<32&&cost<score&&canCollect(b,c)){target=b.x;score=cost}
 }
 }
 for(let o of cars){
 if(o===c||o.done||o.air)continue;
 let d=gap(o.s,c.s);
 if(d>0&&d<38&&abs(o.x-target)<15){
 let side=abs(o.x)>31?-Math.sign(o.x):target>o.x?1:-1;
 target=o.x+side*19;break
 }
 }
 let aim=clamp((clamp(target,-50,50)-c.x)*.024,-.42,.42);
 c.yaw=c.spin?0:follow(c.yaw,aim,13,dt);
 if(c.hold&&c.delay<=0)use(c);
 c.x=clamp(c.x+c.v*sin(c.yaw)*dt,-81,81);
 let curve=wrapAngle(tangent(c.s+14)-tangent(c.s-14))/28;
 c.s+=dt*c.v*cos(c.yaw)/clamp(1-curve*c.x,.6,1.5)
}
// Explicit recovery is always a player choice and never advances track progress.
function returnToRoad(c=me){
 if(state!=='race'||count>0||c.done)return;
 c.x=clamp(c.x,-44,44);c.v=min(c.v,42);
 c.air=c.boost=c.turbo=c.spin=c.settle=0;driftTap=0;
 resetHandling(c);c.immune=max(c.immune,1);
 resetTilt();say('BACK ON TRACK',c)
}
