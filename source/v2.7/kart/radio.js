// Each circuit opens with its own song. Rematches alternate with related
// arrangements. The finishing sprint always gets a different selection.
const raceSongs=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,28,29,30,31,32,33,34];
const titlesOnAir=['Breakwater Run','Switchback','Runway Lights','Market Rush','Violet Current','One More Straight','Off the Leash','Under the Bonnet','Sunday Drive','Lap of Honour','Back on the Grid','Three Jumpers'];
const sprintPairs=[[28,32],[29,33],[30,32],[28,29],[31,29],[32,28],[30,31],[31,28],[29,32],[30,33],[31,30],[28,31],[32,30],[33,32],[33,29],[31,28]];
const visitsByCourse=Array(16).fill(0);
let opener=0,sprint=28,dial=-1;
function pickRaceSongs(){
 const visit=visitsByCourse[course]++,pair=sprintPairs[course];
 const radio=[course===15?34:course,...pair];
 opener=radio[visit*2%3];
 sprint=radio[(visit*2+1)%3];
 dial=-1
}
function raceSong(){return dial>=0?dial:(me?.lap>=2||split.active&&cars[1]?.lap>=2)?sprint:opener}
function sceneSong(){
 switch(state){
 case 'pause':case 'race':return raceSong();
 case 'brief':case 'tour':case 'family':return 36;
 case 'garage':return 35;
 case 'end':return finishPlace<=3?37:38;
 case 'result':return won?37:38;
 case 'credits':case 'welcome':case 'bonus':return 39;
 case 'debut':case 'match':case 'oval':return 14;
 default:return 15
 }
}
function nextSong(){
 if(!prefs.music)return;
 dial=raceSongs[mod(raceSongs.indexOf(raceSong())+1,raceSongs.length)];
 tone(525,.055,'sine',.07,740)
}
function radioButton(){
 const song=raceSong(),label=song<15?routes[song].name:titlesOnAir[song-28].toUpperCase();
 button(156,198,328,32,prefs.music?'':'MUSIC OFF IN SETTINGS',nextSong,aqua);
 if(!prefs.music)return;
 text('NOW   '+label,168,208,11,ink,'left',false,174);
 line(348,204,348,224,'#348f99',1);
 text(padMode?'NEXT SONG  ›':'NEXT SONG  [N]',416,207,12,ink,'center',false,116)
}
// Choose a new recording before reusing the previous one, even on a restart.
const lastTakes=new Map();
function alternate(group,choices,volume,spread=.05){
 let index=floor(rand(choices.length));
 if(index===lastTakes.get(group))index=mod(index+1+floor(rand(choices.length-1)),choices.length);
 lastTakes.set(group,index);
 return playTake(choices[index],volume,1+rand(spread*2)-spread)
}
function hitFoley(id){
 if(!ac||muted||!prefs.fx)return;
 const sound=[57,52,56,76,53,48,91,48,49,55,99,47,75,49,124,79,47,111,49,125,57,58,57,56,91][id];
 playTake(sound,.42,.91+rand(.18));
 alternate('hit',[22,47,48],.4,.12)
}
function garageSound(kind){
 if(!ac||muted||!prefs.fx)return;
 const now=ac.currentTime;
 if(kind==='fit'){playTake(50,.78);voice(fxBus,'keys',now+.155,71,.36,.13);voice(fxBus,'keys',now+.22,78,.5,.12)}
 if(kind==='part')playTake(51,.26,.94+rand(.22));
 if(kind==='shuffle')playTake(50,.49,1.43);
 if(kind==='slot')playTake(61,.34,.85+rand(.15))
}

// Course focus and pad movement sometimes fire together. One tick per move.
let lastMenuSound=-1;
function menuTick(rate=1){
 if(!ac||ac.currentTime-lastMenuSound<.045)return;
 lastMenuSound=ac.currentTime;
 if(!playTake(107,.24,rate*.86))tone(480,.045,'sine',.026)
}
function menuConfirm(rate=1){
 if(!ac)return;
 lastMenuSound=ac.currentTime;
 if(!playTake(108,.25,rate*.88))tone(550,.08,'triangle',.05,695)
}
