// Shared catalogue. A driver can keep three independent builds on this device.
// Star counts are milestones, never currency. No part changes driving physics.
const workshop=(()=>{
 const labels=['Paint','Graphics','Trim','Wing','Rims','Tyres','Lamps','Exhaust','Boost'];
 const styles=[
  finishes.map(a=>a[0]),
  ['Clean','Breakwater','Sprint bars','Twin stripe','Lightning','Chevron','Claw marks','Crown'],
  ['Ivory','Turquoise','Honey','Jade','Orchid','Apricot','Lime','Carbon'],
  ['Touring','Low lip','Arrow','Split plane','Tall fin','Delta','Bi-wing','Falcon'],
  ['Classic five','Wire lace','Moon disc','Blade','Rally cross','Turbine','Split six','Sunburst'],
  ['Road','Slick','Whitewall','Redline','Gravel','Speed stripe','Sea foam','Gold leaf'],
  ['Classic','Twin halo','Amber lens','Ice blue','Pink neon','Emerald','Violet','Starbeam'],
  ['Stock','Chrome twin','Twin carbon','Copper duo','Quads','Flared','Titanium','Gold barrels'],
  ['Ice trail','Solar flare','Mint mist','Pink flash','Purple haze','Dragon fire','Aurora','Stardust']
 ];
 const costs=[
  [0,3,7,12,18,25,33,40],[0,0,2,6,9,14,19,28],[0,0,0,1,4,10,16,23],
  [0,0,3,8,13,20,26,38],[0,0,2,5,11,17,24,35],[0,0,1,5,10,15,22,29],
  [0,0,0,6,12,21,27,31],[0,0,4,8,15,22,30,37],[0,0,3,9,16,25,32,45]
 ];
 const lamps=['#ff4535','#ff7465','#ffb73c','#65eaff','#ff6cac','#59ff9d','#cd85ff','#fff18b'];
 const flames=['#64f4ff','#ff9b23','#50ffc2','#ff67ad','#ad75ff','#ff5341','#5dff54','#ffe443'];
 const metals=['#c1d6e1','#e9f7fd','#565469','#df824b','#98aabe','#ffdcab','#878be2','#f2b746'];
 const treads=['','#232332','#fff3cf','#ef5051','#302737','#f0e019','#54fadc','#ea9e42'];
 const store=SAVE+'.workshop.1',slots=[];
 const valid=v=>Array.isArray(v)&&v.length===labels.length&&v.every(i=>Number.isInteger(i)&&i>=0&&i<8);
 for(let id=0;id<18;id++){
  let data;
  try{data=JSON.parse(localStorage.getItem(store+'.'+id))}catch{}
  slots[id]={active:[0,1,2].includes(data?.active)?data.active:0,sets:[0,1,2].map(i=>valid(data?.sets?.[i])?data.sets[i]:null)}
 }
 let row=0,slot=0,drafts,entry=0,view=0,stars=0,msg='',until=0,back='tour';
 const earned=()=>max(...books.slice(0,unlocked()+1).map(starCount));
 // Keep the saved designs intact when a story is reset. Only fit parts
 // currently earned. Restoring a Tour Code also restores the fitted look.
 let fittedParts;
 function refresh(){
  const budget=earned();
  fittedParts=slots.map(record=>record.sets[record.active]?.map((n,i)=>costs[i][n]<=budget?n:0))
 }
 refresh();
 const fittedSet=id=>fittedParts[id];
 const config=id=>state==='garage'&&id===pick?drafts[slot]:fittedSet(id);
 const clean=id=>{let n=finishFor(id);return [n,n,n,n>=4?4:0,0,0,0,n?1:0,0]};
 function open(){
  back=story?'tour':'menu';row=view=0;entry=t;until=0;
  slot=slots[pick].active;stars=earned();
  drafts=slots[pick].sets.map((v,i)=>v?v.slice():i===0?clean(pick):Array(9).fill(0))
 }
 function close(){go(back)}
 function show(s){msg=s;until=t+1.55}
 function move(dy,dx=0){
  row=mod(row+dy,labels.length);
  let set=drafts[slot];set[row]=mod(set[row]+dx,8);
  garageSound('part');until=0
 }
 function switchSlot(n){slot=mod(n,3);until=0;garageSound('slot')}
 function save(){
  let set=drafts[slot],locked=set.findIndex((n,i)=>costs[i][n]>stars);
  if(locked!==-1){row=locked;show('Needs '+(costs[row][set[row]]-stars)+' more stars');tone(220,.18,'triangle');return}
  let record=slots[pick];record.sets[slot]=set.slice();record.active=slot;refresh();
  try{localStorage.setItem(store+'.'+pick,JSON.stringify(record));show('Build '+letter()+' fitted and saved')}
  catch{show('Fitted for this session only')}
  garageSound('fit')
 }
 function letter(){return 'ABC'[slot]}
 function shuffle(){
  drafts[slot]=costs.map(xs=>floor(rand(xs.filter(k=>k<=stars).length)));
  show('Random build   •   Fit to keep');garageSound('shuffle')
 }
 function camera(){view=(view+1)%4;entry=t;menuTick()}
 function key(code){
  switch(code){
   case 'Escape':close();break;
   case 'ArrowUp':case 'KeyW':move(-1);break;
   case 'ArrowDown':case 'KeyS':move(1);break;
   case 'ArrowLeft':case 'KeyA':move(0,-1);break;
   case 'ArrowRight':case 'KeyD':move(0,1);break;
   case 'Enter':case 'Space':save();break;
   case 'KeyR':shuffle();break;
   case 'KeyV':camera();break;
   case 'KeyQ':switchSlot(slot-1);break;
   case 'KeyE':switchSlot(slot+1);break
  }
 }
 function pad(edges){
  if(edges&1)save();
  else if(edges&4)camera();
  else if(edges&8)shuffle();
  else if(edges&48)switchSlot(slot+(edges&16?-1:1))
 }
 function direction(dir){move(dir===12?-1:dir===13?1:0,dir===14?-1:dir===15?1:0)}
 function chip(x,y,w,h,label,fn,fill,col,edge=fill){
  if(fill===gold||fill===aqua)enamelButton(x,y,w,h,label,fill);
  else{
   const p=cutPanel(x,y,w,h,5);g.fillStyle=fill;g.fill(p);frameEdge(p,false,'#7291b7');
   lettering(label,x+w/2,y+h/2,15,col,w-10)
  }
  buttons.push({x,y,w,h,fn})
 }
 function swatch(i,v,x,y,base,trim){
  const col=[base,trim,trim,base,trim,treads[v]||'#545779',lamps[v],metals[v],flames[v]][i];
  if(i===4||i===5||i===6||i===7){
   oval(x,y,8,8,'#080f1a');oval(x,y,6.7,6.7,col);oval(x,y,4.8,4.8,'#152335');
   if(i===6){glow(g,x,y,13,12,col,.68);oval(x,y,3.1,3.1,white)}
   if(i===4){for(let j=0;j<5;j++)line(x,y,x+5*cos(j*tau/5),y+5*sin(j*tau/5),col,1.7)}
  }else if(i===8){
   glow(g,x,y,18,12,col,.45);for(let a=-1;a<2;a++)line(x-6,y+a*4,x+(a?2:7),y+a*4,col,2)
  }else{
   panel(x-10,y-7,20,14,i===1?base:col,'#172030');
   if(i===1&&v)for(let j=-1;j<=1;j++)line(x+j*5-1,y+5,x+j*5+2,y-5,trim,2);
   if(i===3)line(x-7,y,x+7,y,trim,2)
  }
 }
 function draw(){
  const set=drafts[slot],base=set[0]?finishes[set[0]][1]:paint[pick],accent=finishes[set[2]][2];
  let fitted=slots[pick].active===slot&&set.join()===(fittedSet(pick)||clean(pick)).join();
  const blocked=set.some((v,i)=>costs[i][v]>stars);
  screenHead(names[pick].toUpperCase()+"’S GARAGE");
  let owned=costs.reduce((n,r)=>n+r.filter(a=>a<=stars).length,0);
  text(owned+' / 72 PARTS',424,20,11,white);star(483,26,7);
  text(stars+' / 45   BEST TOUR',611,20,11,gold,'right');
  g.save();g.translate(0,11);
  panel(24,52,270,193,'#101f35','#33506e');
  g.save();g.beginPath();g.roundRect(26,54,266,189,8);g.clip();
  wash(g,26,54,266,189,['#123655','#243c54','#14253a','#11243d']);
  for(let i=0;i<6;i++)line(55+i*42,54,10+i*42,201,'#bdd3ed09',19);
  glow(g,158,150,155,145,base,.67);
  for(let side of [-1,1]){
   let u=159+side*116;
   line(u,99,u,173,accent,3);line(u-6*side,127,u-6*side,173,white,1);
   glow(g,u,152,29,84,accent,.4)
  }
  oval(159,213,123,25,'#040e20');oval(159,211,121,24,accent);oval(159,208,122,24,'#193147');
  oval(159,207,114,21,'#2a4962');oval(159,207,112,20,'#172c40');
  glow(g,159,207,94,21,flames[set[8]],.44);
  const yaw=view?[0,0,Math.PI/2,Math.PI][view]:2.62+(t-entry)*.79;
  for(let m of [-1,1])for(let n of [-1,1]){
   let u=m*16.1*cos(yaw)+n*16.8*sin(yaw),v=m*16.1*sin(yaw)-n*16.8*cos(yaw);
   glow(g,159+u*184/72,222+(.36*v-10.6)*184/72,35,8,'#050914')
  }
  drawDriver(pick,yaw,0,159,222,184,set[0]);
  if(cos(yaw)>.48)for(let m of [-1,1]){
   let col=flames[set[8]],x=159+(m*8*cos(yaw)-22*sin(yaw))*184/72,y=222+(-18+.36*(m*8*sin(yaw)+22*cos(yaw)))*184/72;
   glow(g,x,y+7,11,15,col,.72);line(x,y+2,x,y+10+2*sin(t*25),col,4);line(x,y+2,x,y+6,white,1.5)
  }
  g.restore();
  chip(32,60,69,22,['ORBIT','REAR','SIDE','FRONT'][view],camera,'#0b213b',aqua,'#4c7c99');
  panel(62,221,194,21,'#0a1831ee','#3d546b');
  text(t<until?msg:blocked?'Preview only   •   Locked parts':fitted?'Build '+letter()+'   •   Equipped':'Build '+letter()+'   •   Preview',159,226,10,t<until||blocked?gold:white);
  for(let i=0;i<3;i++){
   chip(24+i*91,251,87,28,'BUILD '+'ABC'[i],()=>switchSlot(i),slot===i?aqua:'#243a54',slot===i?ink:white);
   if(slots[pick].active===i)oval(33+i*91,265,3,slot===i?ink:gold)
  }
  chip(24,286,72,31,'BACK',close,'#304863',white);
  chip(100,286,87,31,'SHUFFLE',shuffle,'#304863',white);
  chip(191,286,103,31,blocked?'LOCKED':fitted?'FITTED':'FIT BUILD',save,blocked?'#324961':gold,blocked?white:ink);
  for(let i=0;i<9;i++){
   let v=set[i],y=52+i*29,active=row===i,cost=costs[i][v];
   panel(303,y,311,27,active?'#295278':'#152d48',active?gold:'#223953');
   text(labels[i],314,y+7,11,active?gold:aqua,'left');
   swatch(i,v,388,y+13,base,accent);
   text('‹',414,y+2,18,white);
   text(styles[i][v],483,y+7,11,white,'center',false,116);
   if(cost>stars){star(559,y+13,5);text(cost,576,y+8,9,gold)}
   else for(let j=0;j<8;j++)box(554+(j%4)*7,y+9+floor(j/4)*6,5,3,j===v?gold:'#5a809e');
   text('›',600,y+2,18,white);
   buttons.push({x:303,y,w:95,h:29,fn:()=>{row=i;move(0)}})
   buttons.push({x:398,y,w:46,h:29,fn:()=>{row=i;move(0,-1)}},{x:444,y,w:170,h:29,fn:()=>{row=i;move(0,1)}})
  }
  g.restore();for(const b of buttons)b.y+=11;
  text(padMode?'D-PAD   Edit      CROSS   Fit      L1 / R1   Builds      SQUARE   View      TRIANGLE   Shuffle      CIRCLE   Back':touch?'Tap the arrows to change a part. Tap the camera to rotate. All upgrades are cosmetic.':'ARROWS   Edit       ENTER   Fit       Q / E   Builds       V   View       R   Shuffle       ESC   Back',320,338,9.5,'#d5ecff','center',false,584)
 }
 // Compare against the best single tour. Replaying an earned star never unlocks it twice.
 const catalogue=costs.flatMap((list,i)=>list.map((at,v)=>({at,label:styles[i][v]+' '+labels[i].toLowerCase()}))).sort((a,b)=>a.at-b.at)
 const rewards=(lo,hi)=>catalogue.filter(item=>item.at>lo&&item.at<=hi)
 function nextReward(){
  const count=earned(),first=catalogue.find(item=>item.at>count)
  return first?'NEXT   /   '+first.label.toUpperCase()+'    •    '+first.at+(first.at===1?' STAR IN ONE STORY':' STARS IN ONE STORY'):'GARAGE COMPLETE    /    72 PARTS'
 }
 function hasBuild(id){return fittedSet(id)?.some(Boolean)??Boolean(finishFor(id))}
 function comment(id,fallback){
  const set=fittedSet(id)
  if(!set)return fallback
  const which=[3,4,8,7,5,6,1,2].filter(i=>set[i])
  if(!which.length)return fallback
  const i=which[(stage+campaign)%which.length],part=styles[i][set[i]]
  return ['','I spotted the '+part+' design from the other end of the grid.','That '+part+' trim really suits your kart.','Let’s see how that '+part+' wing handles the bends!','Those '+part+' rims look even better when they’re spinning.','You brought the '+part+' tyres? I’d better watch you in the corners.','Those '+part+' lights are going to fill my mirrors.','That '+part+' exhaust woke the whole street!','Show me that '+part+' boost again. Just wait till I’m in front.'][i]
 }
 return {refresh,rewards,nextReward,hasBuild,comment,open,draw,direction,pad,key,config,flames,lamps,metals,treads,earned,fittedSet}
})();
