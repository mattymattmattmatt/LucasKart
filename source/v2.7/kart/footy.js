// Five possessions of Goldy. Each shot stores its actual trajectory and
// the jumping player's timing so a slow-motion replay never rolls a new play.
let match=null;
const footyPlays=[
 {id:16,x:184,wind:0,speed:1.45,power:.72,range:.17,label:'Opening kick'},
 {id:6,x:139,wind:0,pace:1.48,label:'Lu on the run'},
 {id:16,x:117,wind:37,speed:1.87,power:.78,range:.14,label:'From the pocket'},
 {id:1,x:196,wind:-16,pace:1.22,label:'Harry sneaks inside'},
 {id:16,x:156,wind:-47,speed:2.1,power:.76,range:.12,label:'After the siren'}
];
const catchAt=.795;
function beginMatch(){
 if(campaign!==2||unlocked()<2||books[2].cleared!==15)return;
 match={round:0,score:[0,0],goals:[0,0],behinds:[0,0],history:[],bonus:false};
 go('match');nextPossession()
}
function nextPossession(){
 const m=match,p=footyPlays[m.round];
 m.play=p;m.defend=p.id!==16;m.phase=m.defend?'ready':'aim';
 m.start=m.tick=t;m.shot=null;m.replay=false;m.manual=false;
 m.aim=0;m.range=p.range+(m.bonus?.07:0);
 // A new line to cover on every attempt, always inside the tall posts.
 m.line=(m.round===1?1:-1)*(9+rand(20));
 buttons=[];padFocus=0;
 if(m.round===4)playTake(24,.72);
 else if(!m.round)playTake(73,.53)
}
function nudgeAim(direction){
 const m=match;
 if(m.phase!=='aim')return;
 m.manual=true;m.aim=clamp(m.aim+direction*5,-140,140)
}
function footyPower(m){
 return 1-abs(1-mod((t-m.start)*(.88+m.round*.061),2))
}
function footyClock(m){
 return (t-m.shot.time)*(m.replay?.53:1)
}
function launchFooty(){
 const m=match,p=m.play;
 const power=m.defend?.74:footyPower(m);
 const error=m.defend?0:power-p.power;
 const excess=Math.sign(error)*max(0,abs(error)-m.range);
 const clean=!m.defend&&abs(error)<.047;
 // Wind bends the ball over its flight. Off-centre boot contact adds a
 // hook or slice beyond the green band. A low ball can be spoiled.
 const end=m.defend?320+m.line:320+m.aim+p.wind+excess*148;
 const diff=abs(end-320),post=abs(diff-42)<3;
 const block=!m.defend&&excess<-.08&&diff<67;
 const points=block||diff>=123?0:diff<39?6:1;
 const duration=m.defend?p.pace:1.18+.21*(1-power);
 m.shot={end,power,clean,post,block,points,scored:false,
  time:t,duration,jump:null,mark:false,spoil:false,contact:.48+duration*catchAt,
  endY:m.defend?123:block?151:115-power*14,
  bend:m.defend?(m.round===3?29:-18):-p.wind*.38,
  arc:m.defend?73:block?42:70+power*14};
 m.bonus=false;m.phase='flight';buttons=[]
}
function matchAction(){
 const m=match,s=m.shot;
 if(m.phase==='aim'){
  m.phase='power';m.start=t;buttons=[];playTake(108,.29,1.16);return
 }
 if(m.phase==='ready'||m.phase==='power'){launchFooty();return}
 if(m.phase==='flight'){
  if(!m.defend||m.replay||s.jump!==null)return;
  const u=footyClock(m);
  if(u<.32||u>=s.contact)return;
  s.jump=u;turfStep(1.21);
  const delta=u-(s.contact-.265);
  s.mark=abs(delta)<.079;s.spoil=abs(delta)<.199;
  if(s.spoil)s.points=0;
  return
 }
 if(m.phase!=='result')return;
 if(m.round===4){m.end=t;go('credits');return}
 m.round++;nextPossession()
}
function replayFooty(){
 const m=match;
 if(m.phase!=='result')return;
 m.phase='flight';m.replay=true;m.shot.time=t;
 m.shot.rang=m.shot.planted=m.shot.kicked=m.shot.touched=false;playTake(83,.27,.93);buttons=[];padFocus=0
}
function resolvePossession(m,u){
 const s=m.shot;
 if(u>=.21&&!s.planted){s.planted=true;turfStep(m.replay?.88:1)}
 if(u>=.48&&!s.kicked){s.kicked=true;bootImpact(s.power,s,m.replay)}
 if(u>=s.contact&&!s.touched){
  s.touched=true;
  if(s.block||s.spoil)playTake(s.mark?90:91,.93,m.replay?.86:1)
 }
 const since=u-(.48+s.duration);
 if(since>=0&&s.post&&!s.block&&!s.rang){
  s.rang=true;playTake(92,.7,m.replay?.82:1)
 }
 if(since>=0&&!s.scored){
  s.scored=true;
  const side=+m.defend;
  m.score[side]+=s.points;
  if(s.points===6)m.goals[side]++;
  if(s.points===1)m.behinds[side]++;
  m.history.push(s.mark?'MARK':s.spoil?'SPOIL':s.block?'BLOCK':s.points===6?'GOAL':s.points===1?'BEHIND':'WIDE');
  m.bonus=s.mark;
  if(s.mark)playTake(97,.62);
  else if(s.points===6)roar();
  else if(s.spoil||s.block)playTake(63,.52);
  else playTake(95,.45,s.points?1.02:.93,.085)
 }
 if(since>.67&&m.phase==='flight'){
  m.phase='result';m.replay=false;padFocus=0;focusPage='';buttons=[]
 }
 return since
}
function flightPoint(p,s,f){
 const from=p.x+23+.45*156;
 return [from+(s.end-from)*f+s.bend*sin(f*Math.PI),
  199+(s.endY-199)*f-s.arc*sin(f*Math.PI)]
}
function overheadTag(x,y,word,color){
 const w=word.length*6.1+14;
 panel(x-w/2,y-13,w,15,'#09132eeb',color);
 text(word,x,y-10.5,9,color,'center',false,w-6);
 g.fillStyle=color;g.beginPath();g.moveTo(x-4,y+1);g.lineTo(x+4,y+1);g.lineTo(x,y+6);g.fill()
}
function contest(m,u,landed){
 const s=m.shot,p=m.play;
 const active=m.defend?16:(m.round===2?1:6);
 const mate=m.defend?(p.id===6?1:6):(active===1?6:1);
 const foot=222,start=m.defend?367:285;
 const running=s&&u>.29;
 const v=running?easeShot((u-.29)/(s.contact-.39)):0;
 const [bx,by]=s?flightPoint(p,s,catchAt):[320,110];
 const follow=clamp(bx,223,415)+(s?.mark?4:18);
 let x=start+(follow-start)*v,h=91;
 const jumpAt=m.defend?s?.jump:s?s.contact-.265:null;
 const f=jumpAt!=null?clamp((u-jumpAt)/.53,0,1):0;
 const reach=sin(Math.PI*f),jumping=f>0&&f<1;
 const save=s&&(s.block||s.spoil);
 // A successful touch meets the painted hand, independent of camera zoom.
 const lift=save&&abs(u-s.contact)<.265?
  max(0,foot-h+6-by)*cos((u-s.contact)*Math.PI/.53):
  (m.defend?18:24)*reach;
 const pose=jumping||save&&abs(u-s.contact)<.22?(s?.mark?3:2):v>0&&v<1?1:0;
 const miss=m.defend&&s&&!s.spoil;
 if(miss&&u>s.contact-.32)x+=easeShot((u-s.contact+.32)/.32)*44;
 // Kicker is on the left. The brother off the ball cuts back towards
 // the goal square and tracks the flight instead of looking at the stand.
 const mx=489-41*v;
 fielder(mate,v>0&&v<1?1:0,mx,234,107+1.4*sin(t*2.7+1));
 fielder(active,pose,x,foot,pose? h:h*1.1+1.4*sin(t*2.4),max(0,lift));
 if(!s){
  overheadTag(mx,132,names[mate].toUpperCase(),cyan);
  overheadTag(x,127,m.defend?'YOU':names[active].toUpperCase(),m.defend?gold:cyan)
 }
 if(s?.mark&&u>=s.contact){
  const d=easeShot((u-s.contact-.145)/.18);
  goldy(x-4-19*d,foot-h+6-lift+d*49,19,1.17)
 }
 bootPose(p.id,u,p.x,293,156,landed&&s.points===6);
 if(!s)overheadTag(p.x,129,m.defend?names[p.id].toUpperCase():'YOU',m.defend?cyan:gold)
}
function matchBall(m,u){
 const p=m.play,s=m.shot;
 if(u<.48)return;
 const f=(u-.48)/s.duration;
 const stopped=(s.block||s.spoil)&&f>=catchAt;
 if(stopped&&s.mark)return;
 if(!stopped&&f>1.17)return;
 const at=k=>{
  if(stopped&&k>=catchAt){
   const [x,y]=flightPoint(p,s,catchAt),q=(k-catchAt)*2.6;
   return [x+140*q,y+128*q-75*sin(q*Math.PI)]
  }
  return flightPoint(p,s,k)
 };
 const [x,y]=at(f);
 if(y>292)return;
 g.save();
 const d=30-min(1,f)*16;
 if(f>1&&!stopped)g.globalAlpha=clamp((1.17-f)/.17,0,1);
 oval(x,293-90*min(1,f),d*.42,d*.088,'#0e112966');
 for(let i=8;i>0;i--){
  const [a,b]=at(max(0,f-i*.012)),[c,e]=at(max(0,f-(i-1)*.012));
  line(a,b,c,e,s.clean?'#fff4a7c0':'#ffd85995',(9-i)*.51)
 }
 glow(g,x,y,d,d,'#ffbd28',s.clean?.5:.24);
 goldy(x,y,d,u-.35);
 g.restore()
}
function footyRing(x,y,r,c,w){
 g.beginPath();g.arc(x,y,r,0,tau);g.strokeStyle=c;g.lineWidth=w;g.stroke()
}
function aimingLine(m){
 const end=320+m.aim+m.play.wind;
 const demo={end,endY:104,bend:-m.play.wind*.38,arc:81};
 const good=abs(end-320)<39,colour=good?'#71ffb8':gold;
 for(let j=0;j<18;j++){
  const f=mod(j/18+t*.17,1),[x,y]=flightPoint(m.play,demo,f);
  if(f<.07)continue;
  oval(x,y,2.35,2.35,'#07193895');oval(x,y,1.6,1.6,colour)
 }
 // The hollow ring is the kick line. The solid reticle includes the wind.
 if(m.play.wind){
  const aim=320+m.aim;
  footyRing(aim,104,6,white,1.25);
  line(aim,104,end,104,'#fffcdeac',1.6)
 }
 const r=10+sin(t*4)*.8;
 glow(g,end,104,22,22,colour,.5);
 footyRing(end,104,r,navy,4.5);footyRing(end,104,r,colour,2.5);
 oval(end,104,3,3,navy);oval(end,104,2,2,white);
 if(m.play.wind){
  panel(452,55,155,24,'#0b1735ef',cyan);
  text('WIND   '+(m.play.wind<0?'<<<   LEFT':'RIGHT   >>>'),529,62,10.4,white)
 }
}
function spoilCue(m,u){
 const s=m.shot,remaining=s.contact-.265-u;
 if(s.jump!==null||remaining<-.21)return;
 const [x,y]=flightPoint(m.play,s,catchAt);
 const radius=clamp(19+remaining*37,8,64);
 const now=abs(remaining)<.199;
 const c=now?'#59ffb5':white;
 footyRing(x,y,19,'#0a1738',4);footyRing(x,y,19,'#59ffb5',2.5);
 footyRing(x,y,radius,navy,4);footyRing(x,y,radius,c,2.5);
 if(now)headline('JUMP!',x,70,21,gold)
}
function scoreStrip(m){
 panel(93,9,454,36,'#071630f5','#7c9ec3');
 const scores=m.score.map((points,i)=>m.goals[i]+'.'+m.behinds[i]+'   ('+points+')');
 text('AFLW',111,20,12,gold,'left');
 text(scores[0],248,20,12,white,'right');
 text(scores[1],393,20,12,white,'left');
 text('BROTHERS',531,20,11,cyan,'right');
 box(261,10,118,34,'#203c63');
 text(m.replay?'SLOW MOTION':'PLAY   '+(m.round+1)+' / 5',320,16,9.7,white);
 for(let j=0;j<5;j++){
  const col=j%2?cyan:gold;
  box(278+j*18,32,13,3,j===m.round?white:j<m.round?col:'#435879')
 }
}
function playResult(m){
 const s=m.shot;
 if(s.mark)return ['BIG MARK!','Bessica takes it cleanly. Wider green zone next kick!'];
 if(s.spoil)return ['SPOILED!',names[m.play.id]+' is denied on the line. No score!'];
 if(s.block)return ['BLOCKED!',(m.round===2?'Harry':'Lu')+' got a hand to it. Aim for the green power band.'];
 if(m.defend)return [names[m.play.id].toUpperCase()+' SCORES!',s.jump===null?'Jump when the two rings meet.':s.jump<s.contact-.265?'Up too early! Wait for the rings to meet.':'Just too late! Jump a little earlier.'];
 if(s.points===6)return [s.clean?'PERFECT PUNT!':'GOAL!',m.round===4?'Goldy sails through after the siren!':s.clean?'Right off the sweet spot. Six points!':'Straight through the big sticks. Six points!'];
 if(s.points===1)return [s.post?'OFF THE POST!':'BEHIND!',s.post?'The post saves the boys. One point.':'Just outside the tall posts. One point.'];
 return ['OUT ON THE FULL','Wide of the posts. No score.']
}
function meter(x,y,w,value,mid,radius,sweet=.047){
 panel(x-3,y-4,w+6,21,'#071328',midBlue);
 box(x,y,w,13,'#853b4e');
 box(x+w*(mid-radius),y,2*w*radius,13,'#30cf91');
 box(x+w*(mid-sweet),y,round(w*2*sweet),13,'#ffe36a');
 const at=x+w*clamp(value,0,1);
 box(at-3,y-4,7,21,navy);box(at-2,y-4,5,21,white)
}
function playControls(m,u,since){
 const s=m.shot,p=m.play;
 const cross=padMode?'CROSS':touch?'TAP':'SPACE';
 const btn=(name,fn=matchAction,col=gold)=>button(414,302,202,42,name,fn,col);
 const note=(a,b)=>{text(a,28,303,12.4,gold,'left',false,366);text(b,28,325,10.7,white,'left',false,368)};
 wash(g,0,282,640,78,['#09152b00','#08142fef','#081631']);
 panel(12,294,616,57,'#071630f7','#7f9fc7');
 if(m.phase==='result'){
  const [label,desc]=playResult(m);
  note(label,desc);
  btn(m.round===4?'FULL TIME  >>':'NEXT PLAY  >>');
  button(452,253,161,30,(padMode?'TRIANGLE   /   ':touch?'':'R   /   ')+'REPLAY',replayFooty,cyan)
 }else if(m.phase==='aim'){
  const need=m.score[1]-m.score[0];
  const last=need>0&&need<6?'A goal wins it!':need===0?'Any score wins it!':need===6?'Six to draw!':'After the siren';
  note(m.bonus?'MARK BONUS   /   Wider power band':m.round===4?last:p.label.toUpperCase()+'   /   BESSICA',
    touch&&!padMode?'Tap between the tall posts or lock the moving target.':'Lock the target between the tall posts. '+(padMode?'Stick to aim.':'Arrows to aim.'));
  btn(cross+'   /   LOCK AIM')
 }else if(m.phase==='power'){
  text('Kick in the green. Gold is the sweet spot!',27,302,11.5,white,'left');
  meter(30,326,357,footyPower(m),p.power,m.range);
  btn(cross+'   /   KICK')
 }else if(m.phase==='ready'){
  note(p.label.toUpperCase()+'   /   DEFEND','Jump as the white ring meets the green ring.');
  btn(cross+'   /   READY',matchAction,cyan)
 }else if(m.defend&&s.jump===null&&u<s.contact&&!m.replay){
  text('Time your jump. Hit gold for a mark!',27,302,11.5,white,'left');
  meter(30,326,357,(u-.32)/(s.contact-.32),1-.265/(s.contact-.32),.199/(s.contact-.32),.079/(s.contact-.32));
  btn(cross+'   /   JUMP',matchAction,abs(s.contact-.265-u)<.199?'#64ffb3':cyan)
 }else{
  const title=m.replay?'SLOW MOTION':since>=0?(s.points===6?'SIX POINTS':s.points?'ONE POINT':'NO SCORE'):m.defend?p.label.toUpperCase():'BESSICA   /   '+p.label.toUpperCase();
  lettering(title,320,323,21,white,558)
 }
}
function playMatch(){
 const m=match,p=m.play,s=m.shot;
 const dt=clamp(t-m.tick,0,.08);m.tick=t;
 if(m.phase==='aim'){
  const input=padMode?padSteer():+down('ArrowRight','KeyD')-down('ArrowLeft','KeyA');
  if(input)nudgeAim(input*dt*24);
  if(!m.manual)m.aim=97*sin((t-m.start)*p.speed-1.21)
 }
 const u=s?footyClock(m):0;
 const since=s?resolvePossession(m,u):-1;
 const landed=since>=0,zoom=s?(m.replay?.29:.135)*easeShot((u-.38)/.78)*(1-easeShot((since+.06)/.56)):0;
 const shake=s?max(0,1-abs(u-.48)*9)*sin(85*u)*1.65:0;
 g.save();// Anchor the zoom above the ball so even a high punt clears the scoreboard.
 g.translate(320,48+shake);g.scale(1+zoom,1+zoom);g.translate(-320,-48);
 hillEnd(m.score[0],m.score[1]);contest(m,u,landed);
 if(s)matchBall(m,u);
 if(s&&u>=s.contact&&(s.block||s.spoil)&&u<s.contact+.26){
  const [x,y]=flightPoint(p,s,catchAt),age=(u-s.contact)/.26;
  g.save();g.globalAlpha=1-age;
  for(let i=0;i<12;i++){
   const a=tau*i/12,d=11+age*16,l=d+4+i%3*2;
   line(x+d*cos(a),y+d*sin(a),x+l*cos(a),y+l*sin(a),i%2?gold:white,1.7)
  }
  g.restore()
 }
 if(!s&&!m.defend)aimingLine(m);
 if(m.defend&&s&&!m.replay&&!landed)spoilCue(m,u);
 g.restore();
 if(landed){
  const pop=1+.18*sin(Math.PI*clamp(since/.29,0,1));
  if(s.points===6||s.mark)confetti(since);
  headline(playResult(m)[0],320,85,32*pop,s.points===6||s.spoil?gold:white,418)
 }
 scoreStrip(m);playControls(m,u,since)
}
pages.match=playMatch;

// The five little scorecards run in the same order as the possessions.
function matchCredits(){
 const m=match,[a,b]=m.score,win=a>b,draw=a===b;
 const perfect=m.goals[0]===3&&b===0;
 const close=win&&m.history[4]==='GOAL'&&a-6<=b;
 const title=perfect?'THREE GOALS, TWO SAVES!':close?'AFTER THE SIREN!':win?'BESSICA WINS!':draw?'ALL SQUARE!':'THE BROTHERS WIN!';
 const line=perfect?'Dad laughs. “Three goals, just like you promised. Two more in the backyard?”':
  close?'Lu grins. “Goldy, after the siren. Just like the Dragons final!”':
  win?'Harry hands Goldy back. “Save a spot for me on your team next Sunday.”':
  draw?'Harry looks at Lu. “How about a decider in the backyard before dinner?”':
  'Bessica grabs Goldy. “Best of three, boys? I know where you’re kicking now.”';
 backdrop(14);
 const card=cutPanel(24,15,592,327,13);
 g.save();g.clip(card);
 postcard(14,24,15,592,222);
 wash(g,24,15,592,327,['#0e132eeb','#2c173970','#08132dfb','#0c1734','#070f29']);
 glow(g,320,124,180,89,win?gold:cyan,.35);
 text('FULL TIME     /     ADELAIDE OVAL',320,27,10,white);
 lettering(title,320,61,29,gold,522);
 for(let team=0;team<2;team++){
  const x=team?514:126,col=team?cyan:gold;
  panel(x-68,99,136,70,'#08142eeb',col);
  text(team?'BROTHERS':'BRISBANE AFLW',x,110,10.5,col);
  lettering(m.goals[team]+'.'+m.behinds[team]+'   ('+m.score[team]+')',x,144,25,white,121)
 }
 // The three siblings turn towards each other for the full-time photo.
 fielder(1,b>a?3:0,246,196,108,0,true);
 fielder(6,b>a?3:0,394,196,109);
 fielder(16,win?3:0,320,205,123);
 if(win)goldy(318,86,24,1.38);
 else goldy(290,164,22,1.38);
 for(let i=0;i<m.history.length;i++){
  const x=104+108*i,c=i%2?cyan:gold;
  panel(x-51,209,102,40,'#0c1d39e8',midBlue);
  text((i%2?'VS   ':'')+names[footyPlays[i].id].toUpperCase(),x,214,8.8,c);
  lettering(m.history[i],x,236,15,white,89)
 }
 text(line,320,264,11.5,white,'center',false,545);
 g.restore();frameEdge(card,false,gold);
 button(66,289,242,37,'FAMILY STORIES',openFamily,white);
 button(332,289,242,37,'PLAY AGAIN',beginMatch,gold);
 if(win)confetti(t-m.end)
}
