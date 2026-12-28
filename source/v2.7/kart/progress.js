// Portable progress for phones that give each downloaded HTML file its own storage.
// Each star mask occupies one octal digit. Never import arbitrary browser data.
function codeCheck(s){
 let sum=7;
 for(let c of s)sum=(sum*31+c.charCodeAt(0))%997;
 return String(sum).padStart(3,'0')
}
function tourCode(){
 const groups=books.slice(0,unlocked()+1).map(b=>String(b.cleared).padStart(2,'0')+b.stars.join(''));
 if(groups.length===1){
  const digits=groups[0]+'00000';
  return 'LK-'+digits.slice(0,2)+'-'+digits.slice(2).match(/.{5}/g).join('-')+'-'+codeCheck(digits)
 }
 return 'LC-'+groups.join('-')+'-'+codeCheck(groups.join(''))
}
function mergeTour(code){
 const data=code.toUpperCase().replace(/[\s-]/g,''),raw=data.slice(2,-3);
 if(data.slice(-3)!==codeCheck(raw))return false;
 let groups;
 if(/^LK\d{2}[0-7]{15}\d{8}$/.test(data)&&Number(raw.slice(17))<16384)groups=[raw.slice(0,17)];
 else if(/^LC(\d{2}[0-7]{15}){2,3}\d{3}$/.test(data))groups=raw.match(/.{17}/g);
 else return false;
 if(groups.some((s,i)=>+s.slice(0,2)>15||(i<groups.length-1&&!s.startsWith('15'))))return false;
 const rank=b=>parts.filter(p=>starCount(b)>=p[0]).length;
 groups.forEach((s,i)=>{
  const b=books[i],prior=rank(b);
  b.cleared=max(b.cleared,+s.slice(0,2));
  b.stars=b.stars.map((m,j)=>m|Number(s[j+2]));
  if(rank(b)>prior)b.finish=rank(b);
  saveSlot(i)
 });
 tally();workshop.refresh();return true
}
const transfer=document.querySelector('#progress'),codeField=transfer.querySelector('input');
function progressDialog(){
 buttons=[];keys={};fingers={};
 transfer.showModal();
 codeField.value=tourCode();codeField.select();
 transfer.querySelector('output').textContent='Copy this code or paste one from another build.'
}
transfer.querySelector('#copy').onclick=async()=>{
 codeField.value=tourCode();codeField.select();
 try{
 await navigator.clipboard.writeText(codeField.value);
 transfer.querySelector('output').textContent='Copied! Keep it in your notes for the next build.'
 }catch{transfer.querySelector('output').textContent='Use Copy on the selected code.'}
};
transfer.querySelector('#merge').onclick=()=>{
 let msg='Check the complete code and try again.';
 if(mergeTour(codeField.value)){
 codeField.value=tourCode();
 const tours=books.slice(0,unlocked()+1);
 msg=tours.reduce((n,b)=>n+starCount(b),0)+' stars · '+tours.reduce((n,b)=>n+b.cleared,0)+' stages cleared. '+(storageOK?'Saved.':'Session only. Keep this code.');
 menuConfirm()
 }
 transfer.querySelector('output').textContent=msg
};
transfer.querySelector('#dismiss').onclick=()=>transfer.close();

// The old numeric suffixes can also contain Quick Race records. Explicit
// empty saves shadow the legacy imports without deleting those shared keys.
let resetError=false,resetOpened=0;
function askReset(){
 resetError=false;resetOpened=t;padFocus=0;focusPage='';go('resetStory')
}
function resetStory(){
 if(state!=='resetStory'||t-resetOpened<.6)return;
 const fresh=books.map(newBook),undo=[];
 try{
  for(let i=0;i<fresh.length;i++){
   const key=bookKey(i),before=localStorage.getItem(key);
   localStorage.setItem(key,JSON.stringify(fresh[i]));
   undo.push([key,before])
  }
 }catch{
  for(const [key,data] of undo.reverse()){
   try{if(data===null)localStorage.removeItem(key);else localStorage.setItem(key,data)}catch{}
  }
  resetError=true;padFocus=0;return
 }
 books.splice(0,books.length,...fresh);book=books[0];
 campaign=stage=course=tries=earned=oldLevel=0;pick=6;
 ({episodes,chapters,radio}=journeys[0]);
 match=rival=secondRival=null;newParts=[];won=story=false;
 storageOK=true;tally();workshop.refresh();titleScene.remember(0);
 best=record();go('home')
}
pages.resetStory=()=>{
 const total=books.reduce((n,b)=>n+b.cleared,0),stars=books.reduce((n,b)=>n+starCount(b),0);
 screenHead('RESET STORY MODE','SETTINGS    /    SAVED PROGRESS');
 const edge=cutPanel(29,73,582,184,12);
 g.save();g.clip(edge);
 postcard(14,29,73,582,184);
 wash(g,29,73,582,184,['#0b1735bc','#07152ee6','#08132afa']);
 lettering('START OVER WITH LU?',320,101,26,gold);
 text(total+' STAGES CLEARED     /     '+stars+' STARS',320,124,12,cyan);
 text('This clears every story, star and campaign time.',320,152,12.5,white);
 text('You’ll need to earn the unlocks again.',320,172,12.5,white);
 text('Settings, Quick Race records and saved kart designs stay.',320,200,11,cyan);
 text('Locked parts return when you earn their stars again.',320,217,11,cyan);
 g.restore();frameEdge(edge,false,'#91cbff');
 text(resetError?'Couldn’t save the reset. Check device storage and try again.':'Keep a copy of your Tour Code to restore stages and stars later.',320,266,10.7,resetError?red:gold);
 button(30,292,177,39,'CANCEL',()=>go('options'),white);
 button(218,292,190,39,'TOUR CODE',progressDialog,aqua);
 button(419,292,191,39,'RESET ALL STORIES',resetStory,'#ff927d')
};
