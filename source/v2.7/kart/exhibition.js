function easeShot(v){v=clamp(v,0,1);return v*v*(3-2*v)}
function hillEnd(a,b){
 g.drawImage(img.hillEnd,0,0,W,H);
 // Scoreboard and camera flashes in the outer.
 g.save();g.fillStyle='#ffefb9';g.font='bold 5px monospace';g.textAlign='left';
 g.fillText('BRISBANE',129,151);g.fillText(state==='match'?'BROTHERS':'ADELAIDE',129,160);
 g.fillText(String(a),182,151);g.fillText(String(b),182,160);g.restore();
 for(let j=0;j<19;j++){
  let p=mod(t*(.67+j*.021)+j*.323,1);
  if(p<.09)glow(g,mod(j*223+83,639),170+mod(j*11,10),8,8,'#f7ffff',1-p/.09)
 }
 // The goal square is centred on the middle opening.
 for(let s of [-1,1]){
  line(320+s*42,202,320+s*78,263,'#fffbd9c7',1.7);
  for(let n of [1,3]){
   let x=320+s*n*42,y=n===1?49:106;
   line(x,202,x+s*68,222,'#16163347',3);
   line(x,y,x,202,'#40425c',5.4);line(x-.4,y,x-.4,202,'#ffffed',4);
   line(x+1,y,x+1,202,'#b7c2da',1);
   box(x-4,171,8,31,'#52112c');box(x-3,171,5,30,'#c52945');
   box(x-3,171,1,30,'#f55d6d');box(x-4,175,8,2,gold);box(x-4,195,8,2,gold)
  }
 }
 line(194,202,446,202,'#fffbd9aa',1.4);line(242,263,398,263,'#fffbd9cb',2);
 for(let j=0;j<34;j++){
  const x=mod(77*j+11*t,640),y=mod(19*j-t*6,235);
  oval(x,y,.55+j%2*.35,.8,'#fff1a773')
 }
}
// Registration follows the planted boot in each of the twelve painted poses.
function onField(id,f,x,y,h,lift=0){
 const col=[44,322,602,989],w=[195,267,359,225],pivot=[152,502,765,1104],row=id===6?0:id===1?1:2;
 const top=[0,416,833][row],heel=[393,813,1241][row],k=h/(heel-top);
 oval(x,y, h*.24-lift*.26,h*.031,'#10192c64');
 oval(x,y,h*.14,h*.017,'#09123374');
 g.drawImage(img.setShot,col[f],top,w[f],heel-top,x+(col[f]-pivot[f])*k,y-h-lift,w[f]*k,h)
}
function goldy(x,y,d,turn){
 const f=mod(floor(turn*65),32);
 if(!gearFrames.has(f))gearFrames.set(f,dropPunt(f));
 g.save();g.translate(x,y);g.rotate(-.31);g.drawImage(gearFrames.get(f),-d/2,-d/2,d,d);g.restore()
}
// Use the reverse angle whenever the player is watching the kicker.
// Pivots sit under the hips. The raised hand is .21 body heights to the left.
function fielder(id,pose,x,y,h,lift=0,faceRight=false){
 const row=id===6?0:id===1?1:2;
 const sx=[22,335,641,980][pose],sw=[287,230,306,243][pose];
 const sy=[0,419,837][row],sh=[416,416,417][row];
 const pivot=[169,457,760,1101][pose],k=h/416;
 oval(x,y,h*.28,h*.04,'#14172855');
 oval(x,y,h*.17,h*.024,'#0e142668');
 g.save();g.translate(x,y-lift);if(faceRight)g.scale(-1,1);
 g.drawImage(img.fielders,sx,sy,sw,sh,(sx-pivot)*k,-h,sw*k,h);
 g.restore()
}
function bootPose(id,u,x,y,h,celebrate=false){
 // Bring the ball from the hands through the drop, then up off the boot.
 const frame=u<.19?0:u<.48?1:u<1.03?2:celebrate?3:0;
 const stride=23*easeShot(u/.46),v=easeShot((u-.19)/.29);
 onField(id,frame,x+stride,y,h);
 if(u<.48){
  const up=easeShot((u-.42)/.06);
  goldy(x+stride+h*(.16+.29*v),y-h*(.52-.22*v+.3*up),h*.183,max(0,u-.35))
 }
}
function debutPunt(u){
 const flight=clamp((u-.48)/1.14,0,1),landed=flight===1;
 const zoom=.11*easeShot((u-.45)/.99)*(1-easeShot((u-1.6)/.73));
 g.save();g.translate(320,139);g.scale(1+zoom,1+zoom);g.translate(-320,-139);
 hillEnd(landed?62:56,59);
 if(!campaign){
  for(let j=0;j<17;j++){
   const y=168+sin(t*5+j*.26)*1.4;
   box(313+j,y,1.2,3.3,'#fb244d');if(j%5===0)box(313+j,y,1,3.3,'#ffb13c')
  }
 }
 bootPose(6,u,167,322,178,landed);
 if(u>=.48&&!landed){
  const bx=270+50*flight,by=215-68*flight-88*sin(flight*Math.PI);
  oval(bx,322-124*flight,10-7*flight,2,'#16172b60');
  glow(g,bx,by,18,18,'#ffcc37',.24);goldy(bx,by,31-flight*19,u-.35)
 }
 if(landed)confetti(u-1.62);
 g.restore()
}
// Keep contact dry. The quieter swish begins only once the ball has left
// the boot. A replay uses the same hit, slowed slightly with the picture.
let lastBoot=84,bootTime=-10;
function bootImpact(power=.82,shot=null,replay=false,level=1){
 if(!ac||muted||!prefs.fx)return;
 const take=shot?.take||84+mod(lastBoot-84+1+floor(rand(2)),3);
 lastBoot=take;if(shot)shot.take=take;
 const rate=(replay?.87:1)*(1.055-.08*power);
 const gain=level*(.86+.32*power);
 if(playTake(take,gain,rate)||playTake(84,gain,rate)){
  if(level===1)bootTime=ac.currentTime;
  playTake(88,level*(.043+.048*power),rate*1.04,.098)
 }
}
function turfStep(rate=1){playTake(87,.19,rate)}

function roar(){if(!alternate('goal',[26,96],.74,.04))playTake(23,.65)}
function afterDebut(){go(campaign===1?'welcome':'credits')}
// Harry's first senior game. A clearance from half back finds Lu for the shot.
function brothersPlay(u){
 const p=clamp((u-.48)/.95,0,1),jump=sin(Math.PI*clamp((u-1.13)/.6,0,1));
 hillEnd(56,59);
 const x=509-51*easeShot((u-.24)/1.1),caught=u>=1.43;
 const pose=u<.24?0:u<1.16?1:u<1.83?3:0;
 const height=pose===3?107:119;
 fielder(6,pose,x,243,height,jump*18);
 bootPose(1,u,142,313,170,caught);
 if(u>=.48){
  const settle=easeShot((u-1.66)/.22);
  const bx=241+(x-5-24*settle-241)*p;
  const by=211+(140+60*settle-211)*p-61*sin(Math.PI*p)-jump*18*p;
  goldy(bx,by,31-10*p,min(.99,u-.35))
 }
 if(u>=.21&&!planted){planted=true;turfStep()}
 if(u>=.48&&!kicked){kicked=true;bootImpact()}
 if(u>=1.43&&!goalCheer){goalCheer=true;playTake(90,.91);playTake(97,.42,1,.085)}
 panel(143,12,354,32,'#121932ec',gold);
 text('FIRST GAME TOGETHER    /    HARRY TO LU',320,22,11,gold);
 panel(319,273,287,41,ink,midBlue);
 text(u<1.43?'Harry calls out. “Straight down the middle!”':'Lu takes the mark. “Beautiful kick, Harry!”',462,287,11,white,'center',false,265)
}
function debut(){
 const elapsed=t-debutStart,brothers=campaign===1;
 const u=elapsed-(brothers?4:1.04);
 if(brothers&&elapsed<3.23){
  brothersPlay(elapsed-.87);
  box(0,0,W,H,'rgba(12,17,36,'+easeShot((elapsed-3)/.23)+')');return
 }
 if(brothers&&harryCut!==debutStart){harryCut=debutStart;planted=kicked=goalCheer=false}
 if(u>=.21&&!planted){planted=true;turfStep()}
 if(u>=.48&&!kicked){kicked=true;bootImpact()}
 if(u>=1.62&&!goalCheer){goalCheer=true;roar()}
 debutPunt(u);
 if(brothers&&elapsed<3.48)box(0,0,W,H,'rgba(12,17,36,'+(1-easeShot((elapsed-3.23)/.25))+')');
 panel(159,10,322,32,'#121932ec',gold);
 text(brothers?'ADELAIDE OVAL    /    LU’S SET SHOT':'ADELAIDE OVAL     /     AFL DEBUT     /     #7',320,20,11,gold);
 if(u<0&&!brothers){
  panel(302,281,306,46,ink,gold);
  text('HARRY   /   ON THE MIC',455,288,9,aqua);
  text('“Mum’s got the scarf up, Lu!”',455,303,12,white)
 }
 if(u>=1.62){
  headline(brothers?'BROTHERS COMBINE!':'FIRST AFL GOAL!',320,93,30,gold);
  panel(327,231,285,41,ink,midBlue);text(brothers?'After the match, Dad waves. “Mum’s calling!”':'“Straight over the scarf! That’s my brother!”',469,245,11,white,'center',false,266);
  button(414,292,194,40,brothers?'MUM’S CALL  >>':'THE FAMILY  >>',afterDebut);
  button(313,292,91,40,'REPLAY',()=>go('debut'),aqua)
 }
}
let harryCut=-1;
pages.debut=debut;
