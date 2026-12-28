// Lucas's AFL journey
// Each chapter has two short exchanges, a payoff, and a rematch line.
// The race button is always available for repeat visits.
let episodes=[
 [
  "First bounce",
  "First game for the Westminster Dragons, Lu. Still want me to walk you out?",
  "Just to the gate, Mum. Harry's brought his toy microphone. How do I know which way to kick?",
  "Look for my red scarf behind the goals. Race you there. No head start today!",
  "Good. If I get there first, you have to wave it every time I get a kick.",
  "You got me, Lu! I nearly wore my arm out waving that scarf. Dad filmed every kick, including the one that hit my chair.",
  "Got to the gate first! I’ll wave the scarf when you’re ready."
 ],
 [
  "Two against one",
  "I've invented a way to get you to pass me the footy, Lu.",
  "Charlie, is that a bike horn taped to your jumper?",
  "You missed me twice in the pocket! See if you can get past me before I give it a blast.",
  "If I kick it right to you on Saturday, will you leave the horn at home?",
  "You beat me, then set up my first goal on Saturday! You should’ve heard Dad. Louder than the horn.",
  "Heard me coming that time! Another race for the horn?"
 ],
 [
  "The scorebook",
  "One goal, two behinds. I've got your stats right here, Lu.",
  "Grandma, why's the score on the back of your shopping list?",
  "I was planning Sunday dinner. Beat me and you can pick dessert.",
  "Deal. And put down an assist for Charlie's goal. I like him better without the horn.",
  "You earned that pudding! The whole family's coming tonight. Tell them what coach said after your third assist. You’re starting in the middle!",
  "Pudding’s still on the table. Try me again."
 ],
 [
  "The first clearance",
  "I've set up the centre bounce with my Hot Wheels. This one's you.",
  "How come my best mate gets the fastest car and I get a tow truck?",
  "Because I'm Swishmoney. Beat me in a real race and we'll swap.",
  "That's your basketball name, Archie. And when I win, I'm taking the orange one.",
  "You got me, Lu. Orange one's yours. That move you tried with the cars worked at the bounce too. Straight out of the middle!",
  "Tow truck for you, Lu. Orange one’s still up for grabs."
 ],
 [
  "The other boot",
  "Better make this quick, Lu. I'm in bed by eight and I know you always turn right.",
  "I've been working on my left after training, Nina.",
  "Against the fence? Let's see you get past someone who moves.",
  "If I go left, will you stay up for the replay?",
  "Fooled me! That left foot got you out of trouble on Saturday too. I watched it twice. Nearly half past eight by the time I got to bed.",
  "I’ve got time for one more before bed."
 ],
 [
  "Last spot on the wing",
  "There's a spot on the Dragons wing. Think you can outrun a netball wing attack?",
  "I'll give it a go, Mikayla. I've been doing laps with Dad.",
  "I saw. He stopped for coffee with a lap to go.",
  "He still owes me a lap. You owe me three.",
  "Too quick for me, Lu! You ran back to help the defenders all afternoon. That's what got you picked on the wing.",
  "Still owe me those laps, Lu!"
 ],
 [
  "Keep your feet",
  "Mikayla says you're quick on the wing. She didn't mention how you land.",
  "I was checking the grass, Anna.",
  "With your nose? Beat me and I'll show you what we do at gymnastics.",
  "How come I have to race both twins just to get one lesson?",
  "Nice balance, Lu! You stayed upright in that last tackle too. The Dragons are through to the prelim.",
  "Good landing. Now let’s work on that last bend."
 ],
 [
  "The late tag",
  "I've watched the footy, the cricket and two basketball games today. Know what they all needed?",
  "Someone else holding the remote, Danny?",
  "Someone who can shake a tag. Try getting away from me before the prelim.",
  "I'll slow down first. Let's see if you can stop as fast as you start.",
  "Lost you completely! That change of pace got you free for the winning kick. See you at the grand final, Lu.",
  "You’ll have to shake me before Saturday."
 ],
 [
  "After the siren",
  "Grand final tomorrow, Lu. You're four points down. You take a mark and the siren goes. What do you do?",
  "Look for Mum's red scarf behind the goals. Then kick it straight over her head.",
  "Phone's away. You've got my full attention. Beat me here and I'll stand with Mum tomorrow.",
  "Good. Make sure Harry gets the kick on video.",
  "You got me, Lu! Four points down yesterday, then your goal after the siren. Dragons by two! The coach wants you to keep the match ball.",
  "Take a breath, Lu. One kick at a time."
 ],
 [
  "Goldy",
  "Lu, can I hold the grand final footy again? Look how it shines. I'm calling it Goldy.",
  "Goldy suits her. Here you go, Harry. Just bring her back before Sunday dinner.",
  "Off to the Draft Combine tomorrow, Lu? I still reckon I’m quicker than you over the first ten metres.",
  "You're on, Leila. Just don't throw in a dance move halfway through.",
  "You had me by the first bend! Top ten in the sprint at the Combine, too. Brisbane want to see Harry’s video of that kick.",
  "That’s my basketball start! You’ll get me next time."
 ],
 [
  "Draft night",
  "I've moved two meetings for draft night and you're pacing a hole in my carpet. Race me?",
  "What if I miss my name, Tahlia?",
  "I've got the radio on in both karts. First one back takes the good chair.",
  "Deal. And if your phone rings, I'm telling them you're in a meeting.",
  "Chair's yours, Lu. Wait, turn it up! Brisbane have picked you! That's it, I'm clearing my calendar for your first game.",
  "I’ll keep your chair warm. Back to the grid?"
 ],
 [
  "The review",
  "First session with the Lions. Bud and I have been through the footage.",
  "Matty, please tell me your cat didn't see me trip.",
  "He walked on the keyboard and played it six times. Eyes up, Lu. See if you can spot me coming past.",
  "Beat you round here and you delete that clip. All six copies.",
  "Good eyes, Lu! You spotted that spare man at training too. The coaches have put you in the reserves this weekend.",
  "Bud wants to watch that finish again."
 ],
 [
  "The last quarter",
  "Grandma and I are back from camping. I've just finished editing your reserves highlights.",
  "How's it looking, Wayno Spielberg?",
  "Plenty of you in the first quarter. Reckon you can still catch me in the last?",
  "Keep the camera running, Grandpa. You'll want this bit.",
  "What a finish! I'm putting that pass right before your goal-saving chase against the Crows reserves. Senior coach wants a word tomorrow.",
  "I’ve got the camera handy. Give me another take."
 ],
 [
  "The phone call",
  "Six in the morning, Lu? I’m just lacing up for Dragons training. Everything alright?",
  "Dad, I'm playing! First AFL game. Adelaide Oval, against the Crows.",
  "I'll meet you there. Bring the kart. I still owe you a lap, remember?",
  "You remember that coffee stop? I thought you’d forgotten since you started the business.",
  "Well done, son. You beat me and I didn't ease off once. Coffee can wait till after your debut. Harry's waiting in the tunnel with his microphone.",
  "Coffee’s on me. Then we’ll go again."
 ],
 [
  "Number seven",
  "Seven looks good on you, Lu. Think you can beat the driveway champion?",
  "Harry, I stopped to tie your shoe. You were halfway up the fence watching the garbage truck!",
  "I still got back in the kart first. Three laps for the title. Guess who I brought along?",
  "Goldy! Hold her up next to Mum’s scarf when you call my first AFL goal.",
  "Too good, big brother. Driveway title's yours. See Mum waving that red scarf? Just like your first Dragons game. Put it straight over her head.",
  "Still the driveway champ! Best of three?"
 ]
];
let radio=[
 "Race you to the gate!",
 "Honk! I'm free!",
 "Still counting, Lu!",
 "Swishmoney's coming!",
 "Nearly bedtime!",
 "I'm still chasing!",
 "Stay on your feet!",
 "Right on your tail!",
 "Aim for the scarf!",
 "Quick off the mark!",
 "Radio's on!",
 "Eyes up, Lu!",
 "Still filming!",
 "No coffee stop!",
 "Last chance, big brother!"
];
let chapters=[
[0, 5, "I’d know that kart anywhere. That’s my Lu!"],
[3, 12, "Can we put that kart on our first album cover?"],
[4, 4, "I'd put that kart on a birthday cake. Maybe skip the wheels."],
[5, 11, "I've got a Hot Wheels car that colour!"],
[6, 8, "Park that thing away from my window at bedtime!"],
[7, 14, "Those colours belong on our team bibs."],
[8, 13, "Give me a matching leotard and I'll do a double."],
[9, 10, "Your kart lights up the whole street. Who needs floodlights?"],
[10, 7, "Hang on. I’m putting my phone down for a proper look at that kart."],
[11, 15, "When you skid, that kart looks like it's dancing."],
[1, 9, "I could sell a hundred of those by lunchtime."],
[2, 0, "Bud’s picked his favourite kart. You might find paw prints on the seat."],
[12, 3, "That paint looks a treat in slow motion."],
[13, 2, "You did that yourself? I'm taking a photo for the shed."],
[14, 1, "My wheelie bin’s getting a makeover as soon as we get home."]
].map(([route,id,remark],n)=>[route,id,episodes[n][0],episodes[n][1],episodes[n][5],remark]);
// Star milestones unlock complete paint schemes. All share the same handling.
const finishes=[
 ['Original','#16b886','#fff1ca'],
 ['Pacific Sprint','#1274cf','#66ffed'],
 ['Sunset Rally','#eb4528','#ffcf47'],
 ['Peppermint','#f5ecd5','#0aa691'],
 ['Midnight Bolt','#29255e','#d386ff'],
 ['Copperhead','#992d21','#ffae61'],
 ['Polar Lights','#07687c','#b4ff57'],
 ['Gold Cup','#d89825','#291f36']
];
const parts=[3,7,12,18,25,33,40].map((cost,i)=>[cost,finishes[i+1][0]]);
function fitted(){
 return Number.isInteger(book.finish)&&book.finish>=0&&book.finish<=level?book.finish:level
}
function paceChange(){return [-14,0,6][prefs.pace]}
const SAVE='lucaskart.road.v2';
let story=false,stage=0,won=false,earned=0,oldLevel=0,storageOK=true,rival=null,gates=[],medals=0,level=0,tries=0;
function newBook(){return {cleared:0,stars:Array(15).fill(0),times:Array(15).fill(0),seen:0}}
let book=newBook();
try{let data=JSON.parse(localStorage.getItem(SAVE));
 if(!data){
  data=JSON.parse(localStorage.getItem('lucaskart.story.v1'));
  if(data){data.times=Array(15).fill(0);}
 }
 if(data&&Array.isArray(data.stars)&&data.stars.length===15&&Array.isArray(data.times)&&data.times.length===15){
 book.cleared=clamp(data.cleared|0,0,15);
 book.stars=data.stars.map(mask=>mask&7);
 book.times=data.times.map(n=>Number.isFinite(n)&&n>0?n:0);
 if(Number.isInteger(data.finish))book.finish=data.finish
 }}catch{storageOK=false}
function tally(){
 medals=book.stars.reduce((sum,m)=>sum+(m&1)+((m>>1)&1)+((m>>2)&1),0);
 level=parts.filter(p=>medals>=p[0]).length;
}
tally();
function saveBook(){saveSlot(campaign)}
let newParts=[];
let planted=false,kicked=false,debutStart=0,goalCheer=false;
function go(next){
 if(split.active&&next==='menu')return split.selectDrivers();
 if(next==='home')split.leave();
 if(['home','family','menu','tour'].includes(next)&&fullCup()&&!books[2].celebrated){
  books[2].celebrated=true;saveSlot(2);next='bonus';story=false
 }
 if(next==="home"){story=false;titleScene.enter()}if(next==="debut"){harryCut=-1;debutStart=t;planted=goalCheer=kicked=false}if(next==="garage")workshop.open();state=next;buttons=[];keys={};fingers={};menuConfirm()}
function openStory(){if(state==='home')titleScene.launch(titleScene.active());else openFamily()}
function quick(){if(state==='home')return titleScene.launch(-1);showDrivers()}
function showDrivers(){story=false;if(pick>=rosterSize())pick=6;go('menu')}
function showStage(i){
 stage=clamp(i,0,min(14,book.cleared));course=chapters[stage][0];tries=0;go('tour')
}
function brief(){exchange=0;course=chapters[stage][0];go('brief')}
function roundEnd(){
 won=[rival,secondRival].every(c=>!c||!c.done||me.finishTime<c.finishTime);
 oldLevel=level;
 const prior=workshop.earned();
 book.stars[stage]|=earned;
 let prev=book.times[stage];if(!prev||clock<prev)book.times[stage]=clock;
 if(won){book.cleared=max(book.cleared,stage+1);tries=0}else tries++;
 tally();workshop.refresh();newParts=workshop.rewards(prior,workshop.earned());if(level>oldLevel)book.finish=level;saveBook();

 fanfare(won);go('result')
}
function advance(){
 if(!won){start();return}
 if(stage===14){if(campaign<2)go('debut');else beginMatch()}else showStage(stage+1)
}
function setupStory(){
 earned=0;gates=[];rival=secondRival=null;
 if(!story)return;
 let id=chapters[stage][1],slot=cars.findIndex(c=>c.id===id);
 if(slot>0)cars[slot].id=cars[7].id;
 rival=cars[7];rival.id=id;
 if(dualFinal()){
  const other=cars.find(c=>c.id===1);if(other)other.id=cars[6].id;
  secondRival=cars[6];secondRival.id=1
 }
 for(let i=1;i<8;i++){
 let c=cars[i];
 c.top=featured(c)?176+stage*1.15+(stage===14?2:0)+paceChange():167+stage*.8+rand(13)+paceChange();
 if(featured(c))c.lane=secondRival?(c===secondRival?-15:15):0;
 let frequency=featured(c)?.22+.036*stage:.12+.017*stage;
 c.lineSkill=[...pads,...ramps].filter(()=>Math.random()<frequency)
 }
 // Each lap offers a different star. Replays fill missing slots only.
 for(let i=0;i<3;i++)gates.push({s:L*([.24,.51,.81][i]+.026*sin(course*3+i)),x:[-29,25,0][i],bit:1<<i,kind:'star'});
}
function challenge(c){
 if(c!==me||!story||c.lap>=3)return;
 let star=gates[c.lap];
 if(!(earned&star.bit)&&abs(gap(star.s,c.s))<16&&abs(star.x-c.x)<(me.magnet?130:20)){
  earned|=star.bit;burst(c,gold,27);c.boost=max(c.boost,1.15);
  say(book.stars[stage]&star.bit?'STAR BOOST!':'GOLD STAR!');playTake(109,.28,.86)||chime([660,880,1320],.075)
 }
}
function star(x,y,r,on=true){
 if(on&&r>=4){g.drawImage(img.gear24,x-r*1.16,y-r*1.16,r*2.32,r*2.32);return}
 g.beginPath();for(let i=0;i<10;i++){let a=i*tau/10-Math.PI/2,d=i%2?r*.51:r;g.lineTo(round(x+cos(a)*d),round(y+sin(a)*d))}
 g.closePath();g.strokeStyle=on?'#a96223':'#526484';g.lineWidth=max(1,r*.24);g.stroke();g.fillStyle=on?gold:deep;g.fill();
 if(on)box(x-r*.25,y-r*.28,max(1,r*.34),max(1,r*.27),white)
}
function stars(x,y,mask,size){for(let i=0;i<3;i++)star(x+(i-1)*size*2.6,y,size,!!(mask&(1<<i)))}
function starGate(o,x,y,k){
 let r=clamp(k*8,5,90);
 oval(x,y,r,.24*r,'#70452786');star(x,y-1.6*r+sin(t*5)*r*.22,r);
 for(let i=0;i<5;i++)box(x+cos(i*tau/5+t)*r*1.3,y-1.6*r+sin(i*tau/5+t)*r*1.3,2,2,white)
}
function storyHUD(){
 let dist=rival.s-me.s;
 panel(10,44,150,24,'#101c38db',midBlue);
 text(names[rival.id]+(rival.done?' finished':dist>0?' ahead':' behind'),16,51,9,dist>0?'#ffad97':aqua,'left',false,90);
 stars(133,56,earned|book.stars[stage],5);
 if(secondRival){
  const ahead=secondRival.s>me.s;
  panel(10,71,150,23,'#101c38db',midBlue);
  text('Harry'+(secondRival.done?' finished':ahead?' ahead':' behind'),16,77,9,ahead?'#ffad97':aqua,'left')
 }
 let gate=gates[me.lap];if(!gate)return;
 let d=gate.s-mod(me.s,L);
 if(d>0&&d<360&&!(earned&gate.bit)){
  const banked=book.stars[stage]&gate.bit;
  panel(250,79,140,22,'#091630df',banked?aqua:gold);
  text((banked?'BOOST':'STAR')+'  '+(gate.x<0?'‹ LEFT':gate.x>0?'RIGHT ›':'CENTRE'),320,84,10,banked?aqua:gold)
 }
}
function wrap(s,x,y,width,size=10,col=white){
 let row='',w=0;
 for(let word of s.split(' ')){
 let span=spanWidth(word+' ',size);
 if(w+span>width){text(row,x,y,size,col,'left');row='';w=0;y+=size+5}
 row+=word+' ';w+=span
 }
 text(row,x,y,size,col,'left');return y+size+5
}
function backdrop(i){
 postcard(i,0,0,W,H);
 wash(g,0,0,W,H,['#07122abb','#0b173b84','#09132ede'])
}
function garage(){workshop.draw()}
let exchange=0;
function continueChat(){
 if(exchange){raceFromChat();return}
 exchange=1;buttons=[];menuTick()
}
function raceFromChat(){if(course===14)go('oval');else start()}
// The handovers happen before the rival steps onto the grid.
function goldyScene(){
 if(campaign===0&&stage===9)return [1,"THE MORNING AFTER THE GRAND FINAL"];
 if(campaign===1&&stage===0)return [6,"HARRY’S EIGHTH BIRTHDAY"];
 if(campaign===2&&stage===5)return [1,"FIRST DAY AT THE DRAGONS"]
}
function briefing(){
 const [i,id,title,,,remark]=chapters[stage],scene=episodes[stage];
 const guest=goldyScene();
 screenHead(title.toUpperCase(),!exchange&&guest?guest[1]:campaign===0&&stage===9?'YEARS LATER    /    AFL DRAFT COMBINE':'CHAPTER '+String(stage+1).padStart(2,'0')+'    /    '+careerTeam());
 if(guest&&!exchange){
  glow(g,533,26,49,32,'#ffd849',.4);icon(6,533,26,37,0);
  lettering('GOLDY',558,26,19,gold,66,'left')
 }else lettering(routes[i].name,616,26,18,white,150,'right');
 for(let j=0;j<2;j++){
  const person=j?pick:!exchange&&guest?guest[0]:id,y=66+j*92,x=j?23:128;
  const cx=j?568:73,p=cutPanel(x,y,489,84,11),col=j?cyan:gold;
  g.save();g.clip(p);
  wash(g,x,y,489,84,j?['#185065f7','#092840fa']:['#253f6dfd','#0b1c3bfa']);
  slashes(x+478,y,84,'#ffffff0c');g.restore();frameEdge(p,false,j?'#69d9f6':'#6697c9');
  glow(g,cx,y+51,74,67,paint[person],.57);
  idleDriver(person,cx,y+84,95);
  lettering(names[person].toUpperCase(),x+16,y+15,16,col,160,'left');
  wrap(scene[1+j+exchange*2],x+16,y+29,457,12.9,'#fffaf1')
 }
 text('Beat '+opponents()+'   /   '+trackActs[i][0],34,257,11,gold,'left',false,566);
 text(guest&&!exchange?['Harry names Lu’s grand final footy. He’ll never forget that kick.','Goldy was Lu’s. Today, on Harry’s eighth birthday, she belongs to Harry.','Harry is passing Goldy on to Bessica for her first training session.'][campaign]:exchange&&workshop.hasBuild(pick)?names[id]+': '+workshop.comment(pick,remark):trackActs[i][1],34,275,10,aqua,'left',false,565);
 button(34,298,125,37,exchange?'< BACK':'< TOUR',()=>{if(exchange)exchange=0;else go('tour')},white);
 button(174,298,148,37,exchange?'TOUR':'SKIP TO RACE',exchange?()=>go('tour'):raceFromChat,aqua);
 button(337,298,268,37,exchange?(i===14?'ENTER THE OVAL':'RACE AS '+names[pick].toUpperCase()+'   >>'):'NEXT   1 / 2   >>',continueChat)
}
function result(){
 let [i,id,title,line,after]=chapters[stage];backdrop(i);
 panel(26,27,588,306,ink,won?gold:red);
 lettering(won?(dualFinal()?'BOTH RIVALS BEATEN':'RIVAL BEATEN'):'REMATCH?',49,57,25,won?gold:white,301,'left');
 text(ordinal(finishPlace)+'   /   '+time(clock),584,53,12,aqua,'right');
 if(!won){
  const first=[rival,secondRival].filter(c=>c?.done).sort((a,b)=>a.finishTime-b.finishTime)[0];
  if(first){id=first.id;text('+'+(me.finishTime-first.finishTime).toFixed(3)+'s  TO  '+names[id].toUpperCase(),584,73,9,gold,'right')}
 }
 idleDriver(id,105,206,94);
 text(names[id],104,213,11);
 if(won)wrap(after,182,95,399,12);
 else{
 const tipY=wrap(dualFinal()&&id===1?'I got there first, Bess. Next time, watch where I drop the bin!':episodes[stage][6],182,94,396,12);
 wrap(stageRecap(),182,tipY+5,396,10,aqua)
 }
 stars(229,199,book.stars[stage],12);text(medals+' / 45 STARS',305,194,11,gold,'left');
 if(fullCup()&&!books[2].celebrated){
 headline('135 STARS   /   BESSIE & BACKYARD UNLOCKED',375,236,13,gold,395)
 }else if(newParts.length){
 const item=newParts[floor(max(0,t-finishAt)*.62)%newParts.length]
 text('GARAGE    /    '+newParts.length+' NEW '+(newParts.length===1?'PART':'PARTS')+'     •     '+item.label.toUpperCase(),182,218,10,aqua,'left',false,395);
 text('Open Garage on the tour to try your new parts.',182,239,10,white,'left');
 }
 else{
 text(me.run.total+'/'+coinLimit+' COINS   '+coinBonus()+' SPEED    /    '+stats.drifts+' DRIFT BOOSTS    /    '+stats.hoops+' HOOPS',182,221,10,aqua,'left',false,396);
 text(storageOK?(won?(stage===14?['Harry’s story unlocked!','Harry and Lu take the field!','AFLW exhibition unlocked!'][campaign]:'Stage cleared. Your stars are saved.'):'Your stars count even on a rematch.'):'Session only. Use Tour Code in Settings to keep your stars.',182,240,9,white,'left')
 }
 if(won)confetti(t-finishAt);
 button(49,266,132,40,'TOUR',()=>go('tour'),white);
 button(194,266,139,40,'REPLAY',start,aqua);
 button(346,266,243,40,won?(stage===14?['AFL DEBUT','BROTHERS IN ARMS','PLAY EXHIBITION'][campaign]:'NEXT STAGE'):'TRY AGAIN',advance)
}
function credits(){
 if(campaign===2){matchCredits();return}
 backdrop(14);panel(23,22,594,316,ink,gold);
 for(let x=0;x<346;x+=2){
 let y=36+Math.round(3*sin(x*.041-t*4));
 box(147+x,y,2,42,gold);box(147+x,y+2,2,38,'#741339')
 }
 text('BRISBANE   /   AFL DEBUT',320,47,16,gold);
 for(let k=0;k<48;k++){
 let x=31+k*97%574,y=28+(k*53+t*(17+k%29))%300;
 if(x<144||x>496)box(x,y,3,4,[gold,aqua,red][k%3])
 }
 for(let j=0;j<16;j++){
 let x=49+j%8*69,y=92+floor(j/8)*65+sin(t*3+j)*4;
 g.drawImage(expression(j,blinkFrame(j,t)),x,y,56,56);star(x+47,y+5,5)
 }
 text('HARRY   /   LIVE FROM ADELAIDE OVAL',320,228,10,aqua);
 text('“Seven for Brisbane, one for the family highlight reel!”',320,242,13,white);
 text('HARRY’S STORY UNLOCKED     /     '+medals+' OF 45 GOLD STARS',320,261,10,aqua);
 button(113,283,200,35,'PLAY AS HARRY',nextTour);button(327,283,200,35,'FAMILY STORIES',openFamily,aqua)
}
const pages={home,tour,garage,brief:briefing,result,credits,oval:ovalIntro};
function pageKey(code){
 if(state==='resetStory'){
  if(code==='Escape')go('options');
  if(code==='ArrowLeft'||code==='ArrowRight'){
   padMode=true;focusPage=state;focusOn(clamp((padFocus<0?0:padFocus)+(code==='ArrowRight'?1:-1),0,2))
  }
  if(code==='Enter'||code==='Space')buttons[padMode&&focusPage===state?max(0,padFocus):0]?.fn();
  return
 }
 if(state==='match'&&(code==='ArrowLeft'||code==='ArrowRight'||code==='KeyA'||code==='KeyD')){
  nudgeAim(code==='ArrowLeft'||code==='KeyA'?-1:1);return
 }
 if(state==='match'&&code==='KeyR'){replayFooty();return}

 if(state==='home'){titleScene.key(code);return}
 if(state==='padHelp'){if(code==='Escape'||code==='Enter'||code==='Space')padBack();return}
 if(state==='bonus'){if(code==='Escape')go('home');else if(code==='Space'||code==='Enter')buttons[0]?.fn();return}
 if(['family','welcome','match'].includes(state)){
  if(code==='Escape'){go(state==='match'?'tour':'home');return}
  if(state==='family'&&['ArrowLeft','ArrowRight'].includes(code)){
   padMode=true;focusPage=state;focusOn(mod((padFocus<0?unlocked():padFocus)+(code==='ArrowRight'?1:-1),unlocked()+1));return
  }
  if(code==='Enter'||code==='Space'){
   if(state==='match')matchAction();else if(state==='welcome')babyBook();else if(padMode&&padFocus>=0)padActivate();else titleScene.fromFamily(unlocked())
  }
  return
 }
 if(state==='garage')return workshop.key(code);
 if(code==='Escape'){go(state==='options'||state==='home'||state==='tour'?'home':'tour');return}
 if(state==='tour'){
 let d={ArrowRight:1,ArrowLeft:-1,ArrowUp:-5,ArrowDown:5}[code];
 if(d)showStage(stage+d);if(code==='KeyG')go('garage')
 }
 if(state==='options'&&code==='KeyC')progressDialog();
 if(state==='debut'&&code==='KeyR'){go('debut');return}
 if(code==='Enter'||code==='Space')({home:openStory,tour:brief,brief:continueChat,oval:start,result:advance,debut:afterDebut,credits:()=>campaign===0?nextTour():openFamily()})[state]?.()
}

function careerTeam(){if(campaign===2)return 'AGE '+bessicaAge()+'   /   '+(stage<5?'FAMILY CUP':stage<12?'DRAGONS':'BRISBANE AFLW');if(campaign===1)return stage<5?'DRAGONS':stage<9?'STATE SQUAD':stage<11?'LIONS CAMP':'BRISBANE LIONS';return stage<9?'WESTMINSTER DRAGONS':stage<11?'AFL DRAFT':stage===11?'LIONS TRAINING':stage===12?'BRISBANE RESERVES':'BRISBANE AFL'}
