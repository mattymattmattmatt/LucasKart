// Menu rendering uses the same logical positions for touch, TV and keyboard.
// The scenic plates are packed in two four-by-two sheets, with a small bleed.
function postcard(i,x,y,w,h){
 const a=i<8?img.coast:img.city;
 const cw=a.width/4,ch=a.height/2,z=max(w/(cw-6),h/(ch-6));
 const sx=(i%4+.5)*cw,sy=(floor(i%8/4)+.54)*ch;
 const top=clamp(sy-h/(2*z),floor(i%8/4)*ch+3,(floor(i%8/4)+1)*ch-3-h/z);
 g.drawImage(a,sx-w/(2*z),top,w/z,h/z,x,y,w,h)
}
function cutPanel(x,y,w,h,cut=6){
 const p=new Path2D();
 p.moveTo(x+cut,y);p.lineTo(x+w,y);p.lineTo(x+w,y+h-cut);
 p.lineTo(x+w-cut,y+h);p.lineTo(x,y+h);p.lineTo(x,y+cut);p.closePath();return p
}
function lettering(label,x,y,size,col=white,limit=600,align='center'){
 g.save();g.font=size+'px RaceDisplay,Arial,sans-serif';g.textBaseline='alphabetic';g.textAlign=align;
 g.fillStyle=col;g.fillText(label,x,y+size*.35,limit);g.restore()
}
function streak(x,y,w,colour='#fffde4'){
 glow(g,x,y,w,1.1,colour,.89);glow(g,x,y,2,6,colour,.66)
}
function slashes(x,y,h,color,n=3){
 g.save();g.translate(x,y);g.transform(1,0,-.33,1,0,0);
 for(let j=0;j<n;j++){g.globalAlpha*=.74;box(j*6,0,3,h,color)}g.restore()
}
function enamelButton(x,y,w,h,label,col){
 const p=cutPanel(x,y,w,h,min(h*.27,9)),primary=col===gold,blue=col===aqua;
 const colours=primary?['#fffcd0','#ffe375','#ffc338','#ff992e']:blue?['#e6ffff','#84f3ff','#43cdff','#3795fa']:col===white?['#ffffff','#f1fcff','#d2e7fa','#9abce5']:['#ffffff',col,col,col];
 g.save();g.lineJoin='round';
 g.strokeStyle='#060c26';g.lineWidth=4;g.stroke(p);
 g.save();g.translate(0,2.6);g.fillStyle=primary?'#ea5617':blue?'#1051af':'#395384';g.fill(p);g.restore();
 g.save();g.clip(p);wash(g,x,y,w,h,colours);
 g.fillStyle='#ffffff36';g.fill(new Path2D('M'+x+' '+y+'h'+w+'L'+x+' '+(y+h*.63)+'Z'));
 if(w>90)slashes(x+w-8,y,h,'#ffffff8f',2);
 g.restore();
 g.strokeStyle=primary?'#fffbb5':'#eaffff';g.lineWidth=1.1;g.stroke(p);
 const back=label.startsWith('<'),forward=label.endsWith('>>')||label.endsWith('>');
 const clean=label.replace(/^<\s*|\s*>+$/g,'');
 const offset=(back?1:forward?-1:0);
 if(offset){
  g.save();g.translate(x+(back?14:w-19),y+h/2);g.scale(-offset,1);
  for(let j=0;j<(back?1:2);j++){
   let u=j*5;line(u-3,-4,u,0,navy,2.2);line(u,0,u-3,4,navy,2.2)
  }g.restore()
 }
 lettering(clean,x+w/2+offset*5,y+h/2-.25,min(21,h*.54),navy,w-(offset?39:19));g.restore()
}
// A single cached full-resolution backdrop keeps the independently animated
// driver, carousel and light sweeps inexpensive on the TV WebView.
let paddockPlate;
function paddock(){
 const s=canvas.width/W;
 if(!paddockPlate||paddockPlate.width!==canvas.width){
  paddockPlate=surface(W*s,H*s);
  const p=paddockPlate.getContext('2d');p.scale(s,s);
  p.drawImage(img.gridDusk,0,0,W,H);
  wash(p,0,0,W,H,['#051333f1','#0c245ab8','#081439ba','#06122fdf','#060c22fa']);
  p.save();p.transform(1,0,-.34,1,0,0);
  for(let i=0;i<8;i++){p.fillStyle=i%2?'#74dafe0b':'#a7cfff0d';p.fillRect(12+i*109,0,i%3===1?53:19,H)}
  for(let j=0;j<4;j++)for(let i=0;i<15;i++)if((i+j)%2) {
   p.fillStyle='#baeaff10';p.fillRect(449+19*i,19*j,19,19)
  }
  p.restore();glow(p,98,10,343,158,'#1966ce',.4);
  glow(p,584,170,273,150,'#8c4bcd',.24);
  wash(p,0,290,W,70,['#080f2700','#060b20cc'])
 }
 g.drawImage(paddockPlate,0,0,W,H);
 line(0,53,640,53,'#719bdd90',.75);line(0,54,640,54,'#061231',.8);
 streak(mod(105*t,820)-90,53,78,'#87eaff')
}
function screenHead(title,sub='',col=gold){
 paddock();
 g.drawImage(marquee,17,8,130,38);
 slashes(163,12,29,cyan,2);
 lettering(title,179,sub?21:26,sub?25:29,col,276,'left');
 if(sub)text(sub,180,34,9.5,'#def5ff','left',false,303)
}
function frameEdge(p,on=false,color='#688ec8'){
 g.save();g.lineJoin='round';
 g.strokeStyle='#06102d';g.lineWidth=on?5:3;g.stroke(p);
 g.strokeStyle=on?'#ffbc31':color;g.lineWidth=on?3:.92;g.stroke(p);
 if(on){g.strokeStyle='#fff9ba';g.lineWidth=1;g.stroke(p)}
 g.restore()
}
function driverCols(){return rosterSize()>16?6:4}
function driverGridStep(dir){
 const cols=driverCols(),count=rosterSize(),row=floor(pick/cols);
 let n=mod(row+dir,Math.ceil(count/cols))*cols+pick%cols;
 if(n>=count)n=dir>0?pick%cols:n-cols;
 select(n)
}
function portraitTile(i,x,y,w,h){
 const on=pick===i,tag=16,p=cutPanel(x,y,w,h),col=paint[i];
 g.save();g.clip(p);
 wash(g,x,y,w,h,[col,'#233b64','#0d1a3b']);
 glow(g,x+w*.53,y+h*.45,w*.82,h*.87,col,.94);
 slashes(x+w-10,y,h,'#ffffff48',3);
 const f=driverFace(i),s=min(w+9,h-tag+6);
 g.drawImage(f,x+(w-s)/2,y+h-tag-s+5,s,s);
 wash(g,x,y+h-tag-5,w,5,['#050b2100','#050b2140']);
 wash(g,x,y+h-tag,w,tag,on?['#fff8a9','#ffb836']:['#1a2a51','#0b162d']);
 line(x,y+h-tag,x+w,y+h-tag,on?'#ffffca':'#ffffff52',.85);
 text(names[i],x+w/2,y+h-13,10.1,on?ink:'#fbfaff','center',false,w-5);
 g.restore();frameEdge(p,on);
 if(on)streak(x+w*.37+sin(t*3)*w*.21,y,24);
 buttons.push({x,y,w,h,fn:()=>select(i)})
}
function driverPreview(){
 const x=383,y=67,w=235,h=222,p=cutPanel(x,y,w,h,11),col=paint[pick];
 g.save();g.clip(p);
 postcard([9,2,13,12,4,8,0,6,5,10,14,11,3,7,13,9,8,15][pick],x,y,w,153);
 wash(g,x,y,w,153,['#10285624','#27448a00','#0c143881','#08152cfb']);
 glow(g,443,137,90,89,col,.44);
 idleDriver(pick,449,206,132);
 glow(g,551,196,62,13,'#071126',1);
 drawDriver(pick,2.5+sin(t*.87)*.68,POSE.idle,554,209,118);
 wash(g,x,201,w,88,['#0e2440eb','#0a1430','#101d3c']);
 line(x,201,x+w,201,col,2);
 g.save();g.translate(x,191);g.transform(1,0,-.31,1,0,0);
 box(0,0,130,26,'#09132d');box(130,0,4,26,col);box(137,0,1.5,26,col);g.restore();
 lettering(names[pick].toUpperCase(),x+13,203,23,white,108,'left');
 const id=special(pick);
 glow(g,413,253,35,36,col,.5);
 icon(id,413,252,45);
 lettering(powers[id][0],444,231,17.5,gold,164,'left');
 wrap(powers[id][1],444,246,163,10.5,'#ebf7ff');
 g.restore();frameEdge(p,false,'#9ac6ee');streak(554,y,35)
}
function menu(){
 screenHead('DRIVER SELECT','QUICK RACE');
 button(526,12,92,29,'< HOME',()=>go('home'),aqua);
 const cols=driverCols(),rows=Math.ceil(rosterSize()/cols);
 const w=(354/cols)-6,h=270/rows-7;
 for(let i=0;i<rosterSize();i++){
  const x=22+(i%cols+(rosterSize()===17&&i>=12?.5:0))*(w+6),y=67+floor(i/cols)*(h+7);
  portraitTile(i,x,y,w,h)
 }
 driverPreview();
 button(383,298,93,32,padMode?'△ GARAGE':touch?'GARAGE':'GARAGE  G',()=>go('garage'),aqua);
 button(484,298,134,32,'CIRCUITS   >>',()=>go('courses'));
 text(padMode?'D-PAD    Select           CROSS    Circuits           TRIANGLE    Garage           CIRCLE    Back':touch?'Tilt or drag to steer    /    Tap left to drift    /    Tap right to fire':'ARROWS    Select           G    Garage           ENTER    Circuits           ESC    Back',320,340,9.4,'#c3e3ff')
}
function numberTab(x,y,n,on,w=39,h=24){
 g.save();g.translate(x,y);
 const r=new Path2D();r.moveTo(0,0);r.lineTo(w,0);r.lineTo(w-h*.35,h);r.lineTo(0,h);r.closePath();
 g.fillStyle=on?'#ffdb48':'#0b1c40ee';g.fill(r);
 lettering(String(n).padStart(2,'0'),w*.43,h*.5,h*.78,on?navy:'#fff9eb');g.restore()
}
function trackCard(i,x){
 const r=routes[i],on=i===course,y=68,w=189,h=207,p=cutPanel(x,y,w,h,11);
 g.save();g.clip(p);
 wash(g,x,y,w,h,['#183454',on?'#203463':'#101d38']);
 postcard(i,x,y,w,144);
 wash(g,x,y+69,w,77,['#060d1e00','#060e24a3','#09132dfa']);
 lettering(r.name,x+11,y+126,22,'#fffef6',w-20,'left');
 numberTab(x,y,i+1,on,44,28);
 if(on){
  g.save();g.translate(x+w-40,y+9);g.transform(1,0,-.27,1,0,0);check(0,0,6,5);g.restore()
 }
 line(x,y+145,x+w,y+145,on?'#ffcd49':'#708ab7',1);
 for(let j=0;j<8;j++)line(x+w-84+j*12,y+145,x+w-99+j*12,y+h,'#d5f2ff0b',4);
 lettering(r.title.toUpperCase(),x+11,y+166,16,on?gold:white,104,'left');
 text(trackActs[i][0],x+11,y+181,10.5,'#97e8ff','left',false,102);
 const {line:path,project}=routePath(r,x+151,y+175,59,54);
 mapStroke(path,[['#06122b',6],[on?gold:r.color,3.2],['#ffffff80',.9]]);
 const [u,v]=project(r.line[0]);
 check(u-3,v-2,4,2);
 if(on){
  const q=project(r.line[floor(mod(t*.16,1)*r.line.length)]);
  glow(g,...q,10,10,'#ffc345');oval(...q,3.4,3.4,white);oval(...q,1.8,1.8,red)
 }
 g.restore();frameEdge(p,on);
 if(on)streak(x+99+sin(t*2)*67,y,37);
 buttons.push({x,y,w,h,fn:()=>choose(i)})
}
function courseMenu(){
 const page=floor(course/3);
 screenHead('CIRCUIT SELECT',split.active?'P1 PICKS    /    '+split.picks.map(i=>names[i].toUpperCase()).join('   vs   '):'QUICK RACE    /    '+names[pick].toUpperCase());
 button(419,12,71,28,'< PREV',()=>turnPage(-1),aqua);
 text((page+1)+'  /  '+Math.ceil(circuitCount()/3),518,20,11,white);
 button(547,12,71,28,'NEXT >',()=>turnPage(1),aqua);
 if(page===5){
  trackCard(15,225);
  idleDriver(17,122,244,162);
  lettering('FETCH!',515,135,33,gold);
  wrap('Catch a tennis ball for a boost and a coin magnet.',451,168,148,12)
 }else for(let n=0;n<3;n++)trackCard(page*3+n,23+n*202);
 button(23,292,114,39,'< DRIVERS',()=>go('menu'),white);
 text(split.active?'3 LAPS    /    2 PLAYERS + 6 CPU':best?'BEST TIME     '+time(best):'3 LAPS     /     8 KARTS',294,296,11,cyan);
 text(trackActs[course][1],294,315,10.6,white,'center',false,285);
 button(451,292,165,39,split.active?'START RACE   >>':'QUICK RACE   >>',start)
}
function tourTile(n){
 const x=22+n%5*65,y=67+floor(n/5)*65,w=58,h=58,locked=n>book.cleared,on=n===stage;
 const p=cutPanel(x,y,w,h);
 g.save();g.clip(p);
 if(locked){
  wash(g,x,y,w,h,['#23385cea','#101d37ee']);slashes(x+54,y,h,'#ffffff0b');
  lettering(String(n+1).padStart(2,'0'),x+28,y+20,22,'#99adcf');
  g.lineWidth=1.7;g.strokeStyle='#6e84ab';g.beginPath();g.arc(x+29,y+38,3.5,Math.PI,tau);g.stroke();
  box(x+23,y+38,12,8,'#6e84ab');oval(x+29,y+41,1.6,1.6,'#1a2643')
 }else{
  const id=chapters[n][1];
  wash(g,x,y,w,h,[paint[id],'#1a2947','#09132d']);glow(g,x+28,y+23,55,44,paint[id],.73);
  g.drawImage(driverFace(id),x+8,y+1,44,44);
  wash(g,x,y+39,w,19,['#07112300','#081328','#091329']);
  numberTab(x,y,n+1,on,19,12);stars(x+29,y+50,book.stars[n],5.5);
  buttons.push({x,y,w,h,fn:()=>showStage(n)})
 }
 g.restore();frameEdge(p,on,locked?'#41567e':'#89c9e5');
 if(on)streak(x+30+13*sin(t*2.8),y,25)
}
function tour(){
 const [i,id]=chapters[stage],x=358,w=259,y=67,h=188;
 screenHead(tourNames[campaign].toUpperCase(),names[pick].toUpperCase()+'    /    '+careerTeam());
 star(522,26,10);lettering(medals+' / 45 STARS',615,26,18,white,78,'right');
 for(let n=0;n<15;n++)tourTile(n);
 const p=cutPanel(x,y,w,h,11);
 g.save();g.clip(p);
 postcard(i,x,y,w,142);
 wash(g,x,139,w,116,['#0a122300','#071025ab','#0a1735','#101e3c']);
 numberTab(x,y,stage+1,true,41,24);
 const dual=dualFinal();
 for(const [driver,dx,size,angle] of (dual?[[1,130,75,-2.8],[pick,52,92,2.35],[id,206,91,-2.35]]:[[pick,69,106,2.35],[id,190,106,-2.35]])){
  glow(g,x+dx,189,size*.59,11,'#060b21',1);
  drawDriver(driver,angle+.07*sin(1.7*t),0,x+dx,195,size)
 }
 lettering(routes[i].name,x+w/2,206,22,'#fffbea',228);
 text(routes[i].title+'    /    Beat '+opponents(),x+w/2,220,11,gold,'center',false,238);
 text(book.times[stage]?'BEST TIME    '+time(book.times[stage]):'3 LAPS    /    3 GOLD STARS',x+w/2,237,9.3,cyan);
 g.restore();frameEdge(p,false,'#9cf0ff');streak(x+195,y,31);
 const finish=finishes[workshop.fittedSet(pick)?.[0]??fitted()][0];
 text(!storageOK?'Save unavailable. Progress lasts this session.':workshop.nextReward(),181,271,10,white,'center',false,320);
 text((workshop.fittedSet(pick)?'CUSTOM    /    ':'KART    /    ')+finish.toUpperCase(),488,271,10,cyan,'center',false,258);
 button(22,298,139,37,unlocked()?'< STORIES':'< HOME',()=>unlocked()?openFamily():go('home'),white);
 button(172,298,168,37,'GARAGE',()=>go('garage'),aqua);
 button(x,298,w,37,'MEET '+opponents().toUpperCase()+'  >>',brief)
}
function familyScreen(){
 screenHead('FAMILY STORIES','CHOOSE YOUR DRIVER');
 const last=unlocked(),w=last===2?201:243;
 for(let i=0;i<=last;i++){
  const id=drivers[i],x=320+(i-(last+1)/2)*w+6,mid=x+(w-12)/2,b=books[i];
  const on=padMode&&focusPage===state?padFocus===i:titleScene.active()===i;
  const p=cutPanel(x,69,w-12,213,12);
  g.save();g.clip(p);
  postcard([0,2,8][i],x,69,w-12,153);
  wash(g,x,118,w-12,123,['#080e1e00','#081128b8','#08132d']);
  idleDriver(id,mid,211,145);
  wash(g,x,188,w-12,94,['#101d3d00','#0d1633','#09132e','#0a1734']);
  lettering(names[id].toUpperCase(),mid,214,23,gold);
  text(tourNames[i],mid,231,11.6,white);
  line(x+12,251,x+w-24,251,'#6b95b6aa',.7);
  text(b.cleared===15?'COMPLETE':b.cleared?'STAGE '+(b.cleared+1)+' / 15':'NEW STORY',x+13,261,10,cyan,'left');
  star(x+w-77,266,7);text(starCount(b)+' / 45',x+w-25,261,10,white,'right');
  g.restore();frameEdge(p,on);if(on)streak(mid,69,44);
  buttons.push({x,y:69,w:w-12,h:213,fn:()=>titleScene.fromFamily(i)})
 }
 const replay=last===2&&books[2].cleared===15;
 button(replay?103:236,301,168,36,'< HOME',()=>go('home'),white);
 if(replay)button(286,301,251,36,'AFLW EXHIBITION',()=>{loadTour(2);beginMatch()})
}
