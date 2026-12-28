// The build embeds compact MP3s. Decode only the selected theme and small effects.
const takes=new Map(),loops=new Map();
let playingTheme,themeBuffer,themeFailed=false;
function decodeTake(i){
 const raw=atob(audioPack[i]),bytes=new Uint8Array(raw.length);
 for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n);
 return ac.decodeAudioData(bytes.buffer)
}
function audioSource(buffer,bus,loop=false){
 const node=ac.createBufferSource(),gain=ac.createGain();
 node.buffer=buffer;node.loop=loop;gain.gain.value=0;
 node.connect(gain).connect(bus);
 return {node,gain:gain.gain}
}
async function loadEffects(){
 const early=[82,80,81,83,107,108,84,85,86,87,88,90,91,92,100,101];
 const rest=Object.keys(audioPack).map(Number).filter(i=>i>=16&&(i<28||i>=40));
 for(const i of new Set([...early,...rest])){
  try{
   const buffer=await decodeTake(i);
   takes.set(i,buffer);
   if([17,18,19,23,89,103,104].includes(i)){
    const sound=audioSource(buffer,fxBus,true);
    sound.node.start();loops.set(i,sound)
   }
  }catch{} // Synthesised cues remain available when decoding is unsupported.
 }
}
function playTake(i,level,rate=1,delay=0){
 if(!ac||muted||!prefs.fx||!takes.has(i))return false;
 const {node,gain}=audioSource(takes.get(i),fxBus);
 gain.value=level;node.playbackRate.value=rate;node.start(ac.currentTime+delay);return true
}
function loopMix(i,level,rate,ease){
 const sound=loops.get(i);
 if(!sound)return;
 ease(sound.gain,level);ease(sound.node.playbackRate,rate)
}

// Decode only one song at a time. Keep the current recording audible until
// its replacement is ready. Discard outdated requests after fast menu changes.
let loadingSong=false;
function requestRecording(id){
 if(loadingSong||themeBuffer||themeFailed||playingTheme?.id===id)return;
 loadingSong=true;
 decodeTake(id).then(buffer=>{
  if(songId===id)themeBuffer=buffer
 }).catch(()=>{
  if(songId===id){themeFailed=true;fadeOutSong(ac.currentTime)}
 }).finally(()=>{loadingSong=false})
}
function fadeOutSong(now){
 if(!playingTheme)return;
 playingTheme.gain.setTargetAtTime(0,now,.088);
 playingTheme.node.stop(now+.51);playingTheme=null
}
function playRecording(){
 if(!themeBuffer)return;
 const now=ac.currentTime;
 fadeOutSong(now);
 playingTheme=audioSource(themeBuffer,songBus,true);
 playingTheme.id=songId;
 playingTheme.gain.setTargetAtTime(1,now,.14);
 playingTheme.node.start();themeBuffer=null
}
