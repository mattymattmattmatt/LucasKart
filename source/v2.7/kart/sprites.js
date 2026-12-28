// Half-step views provide 48 projected headings per rotation.
const POSE={idle:0,roll:1,turn:3,slide:4,jump:6,boost:7,hit:8,use:9};
function drawDriver(id,yaw,pose,x,y,size,finish=finishFor(id)){
 const view=mod(round(yaw*48/tau),48)/2,column=min(view,24-view);
 g.save();
 g.translate(x,y);
 if(view>12)g.scale(-1,1);
 let breath=pose===0?round(4*sin(t*2.7+id))/4:0;
 if(!pose&&column>=8.5){
  const blink=blinkFrame(id,t+id*.37);
  if(blink){pose=12+blink;breath=round(breath)}
 }
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 g.drawImage(paintedKart(id,column,pose,view>12,state==='race'?(size>132?3:2):clamp(Math.ceil(size*canvas.width/W/72),2,5),breath,false,finish),-size/2,-size,size,size);
 g.restore()
}
function animation(c){
 const cadence=floor(abs(c.s)/9)%2;
 if(c.spin)return POSE.hit;
 if(c.air||c.hop)return POSE.jump;
 if(c.throwTime)return POSE.use+clamp(floor((.36-c.throwTime)/.09),0,3);
 if(c.drift)return POSE.slide+cadence;
 if(c.boost)return POSE.boost;
 if(c.v<3)return POSE.idle;
 if(c.player?abs(c.wheel)>.28:abs(c.yaw)>.23)return POSE.turn;
 return POSE.roll+cadence
}
