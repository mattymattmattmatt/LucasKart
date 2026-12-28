// The TV host sends Android gamepad events in standard browser button order.
// Chrome's Gamepad API uses the same path in the standalone HTML edition.
const isTV=location.pathname==='/android_asset/LucasKart.html'&&location.protocol==='file:';
// Older Android TV WebViews may lack canvas roundRect.
if(!CanvasRenderingContext2D.prototype.roundRect){
 CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){
 r=Math.min(Number(r),w/2,h/2);this.moveTo(x+r,y);
 this.arcTo(x+w,y,x+w,y+h,r);this.arcTo(x+w,y+h,x,y+h,r);
 this.arcTo(x,y+h,x,y,r);this.arcTo(x,y,x+w,y,r);this.closePath()
 }
}
let padMode=isTV, padMask=0, padX=0, padY=0, trigger=0, brakeTrigger=0;
let focusPage='',padFocus=-1,navDirection=0,repeatAt=0,webPad=null;
const seatPad=c=>split.active&&c?.player?split.inputs[c.player-1]:null;
const pressed=(i,c)=>!!((seatPad(c)?.mask??padMask)&(1<<i));
const padGas=c=>seatPad(c)?.gas??trigger;
const padThrottle=c=>pressed(0,c)||pressed(7,c)||padGas(c)>.08;
const padBrake=c=>pressed(6,c)||(seatPad(c)?.brake??brakeTrigger)>.08;
function padSteer(c){
 if(pressed(14,c)||pressed(15,c))return +pressed(15,c)-pressed(14,c);
 const dead=.14,axis=seatPad(c)?.x??padX;
 let x=clamp((abs(axis)-dead)/(1-dead),0,1);
 return Math.sign(axis)*(prefs.stick===0?x*(.45+.55*x):prefs.stick===2?min(1,x*1.25):x*(.7+.3*x))
}
function padReset(){
 split.reset();
 padX=padY=trigger=brakeTrigger=padMask=navDirection=0;
 if(state==='race')pause()
}
function padBack(){
 if(split.active)return split.back();
 if(transfer.open){transfer.close();return}
 if(state==='padHelp'){go(helpFrom);return}
 if(state==='home')return;
 if(state==='bonus'||state==='family'||state==='welcome'){go('home');return}
 if(state==='match'){go('tour');return}
 if(state==='debut'){afterDebut();return}
 action('Escape')
}
function defaultButton(){
 switch(state){
 case 'family':return unlocked();
 case 'menu':return 1+pick;
 case 'courses':return 2+course%3;

 case 'tour':case 'result':case 'brief':return buttons.length-1;
 case 'pause':return buttons.findIndex(b=>b.fn===pause);
 default:return 0
 }
}
function focusOn(n,preview=false){
 padFocus=clamp(n,0,buttons.length-1);
 if(!preview)return;
 if(state==='menu'&&n>=1&&n<=rosterSize())pick=n-1;
 if(state==='courses'&&n>=2&&n<(course===15?3:5)){course=floor(course/3)*3+n-2;best=record()}

 if(state==='tour'&&n<buttons.length-3)showStage(n)
}
function padActivate(){
 if(!buttons.length||focusPage!==state)return;
 const n=padFocus,b=buttons[n];if(!b)return;
 if(state==='menu'&&n>=1&&n<=rosterSize()){select(n-1);go('courses');return}
 if(state==='courses'&&n>=2&&n<(course===15?3:5)){choose(floor(course/3)*3+n-2);start();return}
 if(state==='tour'&&n<buttons.length-3){showStage(n);brief();return}

 b.fn()
}
function padMove(dir){
 if(state==='home')return titleScene.navigate(dir);
 if(state==='garage')return workshop.direction(dir);
 if(transfer.open){
 const fields=[codeField,...transfer.querySelectorAll('button')];
 let i=fields.indexOf(document.activeElement);
 fields[mod(i+(dir===12||dir===14?-1:1),fields.length)].focus();return
 }
 const b=buttons[padFocus];if(!b||state==='race')return;
 const horiz=dir>=14,sign=(dir===13||dir===15)?1:-1;
 if(state==='courses'&&((dir===14&&padFocus===2)||(dir===15&&padFocus===(course===15?2:4)))){
 choose(course+sign);focusOn(2+course%3);return
 }
 let best=Infinity,which=-1;
 buttons.forEach((q,i)=>{
 const dx=q.x+q.w/2-b.x-b.w/2,dy=q.y+q.h/2-b.y-b.h/2;
 const forward=sign*(horiz?dx:dy),along=abs(horiz?dy:dx);
 if(forward<4)return;
 const overlap=(horiz?b.h+q.h:b.w+q.w)/2;
 const score=forward+max(0,along-overlap)*3+along*.38;
 if(score<best){best=score;which=i}
 });
 if(which>=0){focusOn(which,true);menuTick()}
}
function padInput(mask,x,y,gas,brake){
 const edges=mask&~padMask;
 padMask=mask;padX=x;padY=y;trigger=gas;brakeTrigger=brake;
 if(!padMode&&(edges||abs(x)>.3||abs(y)>.3||gas>.1)){
 padMode=true;focusPage='';if(state==='race')auto=false
 }
 if(edges||gas>.1&&!ac)sound();
 if(transfer.open){
 if(edges&2)transfer.close();
 else if(edges&1)document.activeElement?.click();
 return
 }
 if(state==='match'&&match.phase==='aim'&&(edges&49152))nudgeAim(edges&32768?1:-1);
 if(state==='match'&&match.phase==='result'&&edges&8){replayFooty();return}
 if(padMode&&state!=='race'){
  if(state==='home')titleScene.focus();
  else if(focusPage!==state&&buttons.length){focusPage=state;focusOn(defaultButton())}
  // Android can deliver press and release between two WebView frames.
  const move=[12,13,14,15].find(i=>edges&(1<<i));
  if(move&&buttons.length&&focusPage===state){padMove(move);navDirection=move;repeatAt=performance.now()+355}
 }
 if(edges&2){padBack();return}
 if((edges&512)&&(state==='race'||state==='pause')){pause();return}
 if(state==='race'){
 if(count<=0&&edges&4)use(me);
 if(edges&8)returnToRoad();
 return
 }
 if(state==='garage')return workshop.pad(edges);
 if(focusPage!==state)return;
 if(edges&1){padActivate();return}
 if(state==='courses'&&edges&48){turnPage(edges&16?-1:1);focusOn(2+course%3)}
 if((state==='tour'||state==='menu')&&edges&8)go('garage');
}
function pollPad(now){
 if(!isTV&&navigator.getGamepads){
 const live=Array.from(navigator.getGamepads()).filter(p=>p?.connected&&p.mapping==='standard');
 if(live.length||webPad!==null){
  webPad=live[0]?.index??null;
  padsChanged(live[0]?.index??-1,live[1]?.index??-1);
  for(const p of live.slice(0,2)){
   let bits=0;
   for(let i=0;i<16;i++)if(p.buttons[i]?.pressed)bits|=1<<i;
   padEvent(p.index,bits,p.axes[0]||0,p.axes[1]||0,p.buttons[7]?.value||0,p.buttons[6]?.value||0)
  }
 }
 }
 if(split.active&&(!split.available||state==='versus')){
  navDirection=0;
  if(split.available)split.repeat(now);
  return
 }
 if(!padMode||state==='race'||state!==focusPage){navDirection=0;return}
 let dir=[12,13,14,15].find(i=>pressed(i))||0;
 if(!dir&&max(abs(padX),abs(padY))>.55)dir=abs(padX)>abs(padY)?(padX<0?14:15):(padY<0?12:13);
 if(dir&&(navDirection!==dir||now>=repeatAt)){
 padMove(dir);repeatAt=now+(navDirection===dir?145:355)
 }
 navDirection=dir
}
function padHighlight(){
 if(state==='home'){titleScene.focus();return}
 if(state==='versus'||split.active&&!split.available)return;
 if(!padMode)return;
 if(state==='garage'||state==='race'||!buttons.length){focusPage=state;if(!buttons.length)padFocus=-1;return}
 if(focusPage!==state||!buttons[padFocus]){focusPage=state;focusOn(defaultButton());navDirection=0}
 let b=buttons[padFocus];if(!b)return;
 const p=cutPanel(b.x-1.7,b.y-1.7,b.w+3.4,b.h+3.4,min(10,b.h*.23));
 g.save();g.lineJoin='round';
 g.strokeStyle='#080f2e';g.lineWidth=4;g.stroke(p);
 g.strokeStyle='#ffb328';g.lineWidth=2.5;g.stroke(p);
 g.strokeStyle='#fffccf';g.lineWidth=1.2;g.stroke(p);
 streak(b.x+b.w*(.5+.29*sin(t*2.6)),b.y-1.7,min(35,b.w/3));g.restore()
}
let helpFrom='home';
function openPadHelp(){helpFrom=state;go('padHelp')}
pages.padHelp=()=>{
 screenHead('CONTROLLER','DUALSHOCK 4    /    BUTTON GUIDE');
 text(split.available?'2 PADS CONNECTED':'Connect two pads for 2 Player',611,21,10,split.available?cyan:white,'right',false,189);
 const rows=[['Left stick / D-pad','Steer or move through menus'],['Cross  /  R2','Confirm with Cross. Hold either to accelerate.'],['L2','Brake'],['R1','Hop or hold through a turn to drift'],['Square','Use held item'],['Triangle','Reset on track or open Garage'],['Options / Circle','Pause, resume or go back with Circle'],['L1 / R1','Change circuit page']];
 for(let [i,[label,action]] of rows.entries()){
 let y=73+i*27;
 box(28,y-6,584,25,i%2?'#0a1738d9':'#19345aed');box(28,y-6,3,25,i%2?'#458ab0':cyan);
 text(label,48,y,11.4,cyan,'left');text(action,223,y,11.4,white,'left',false,372)
 }
 const active=pressed(2)?'SQUARE':pressed(3)?'TRIANGLE':pressed(5)?'R1':pressed(4)?'L1':pressed(9)?'OPTIONS':padBrake()?'L2':padThrottle()?'GAS':'TEST INPUT';
 text(active,110,302,10,cyan);
 box(47,321,126,3,midBlue);oval(110+padSteer()*60,322,5,5,gold);
 text('L2',463,299,10,cyan);text('R2',463,317,10,cyan);
 for(let i=0;i<2;i++){
 let power=i?(trigger||+pressed(7)):(brakeTrigger||+pressed(6));
 box(482,301+i*18,97,7,midBlue);box(482,301+i*18,97*power,7,gold)
 }
 button(218,295,204,35,'BACK',padBack,gold)
};
