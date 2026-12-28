let fxBus,songBus,noise,pulse=0,songId=-1,nextNote=0,skid,wind;
function initMix(){
 fxBus=ac.createGain();songBus=ac.createGain();
 makeBank();loadEffects();
 let limiter=ac.createDynamicsCompressor();
 limiter.threshold.value=-10;limiter.knee.value=8;limiter.ratio.value=8;limiter.attack.value=.004;limiter.release.value=.16;
 fxBus.gain.value=muted?0:prefs.fx*.4;songBus.gain.value=muted?0:prefs.music*.27;
 fxBus.connect(limiter);songBus.connect(limiter);let master=ac.createGain();master.gain.value=.68;limiter.connect(master).connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
 let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 function road(freq,q){
 let s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();
 s.buffer=noise;s.loop=true;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
 v.gain.value=0;s.connect(f).connect(v).connect(fxBus);s.start();return v.gain
 }
 skid=road(1650,4);wind=road(460,.65);rumble=road(156,1.25);
 // Combustion harmonics with a quieter second cylinder and tyre whine.
 engine=ac.createOscillator();volume=ac.createGain();volume.gain.value=0;
 engine.setPeriodicWave(ac.createPeriodicWave(new Float32Array(12),new Float32Array([0,.62,.7,.28,.37,.16,.23,.11,.09,.04,.08,.04])));
 engine.connect(volume).connect(fxBus);engine.start();
 squeal=ac.createOscillator();squealGain=ac.createGain();squealGain.gain.value=0;squeal.type='triangle';
 squeal.connect(squealGain).connect(fxBus);squeal.start();crowdSound()
}
function note(bus,when,hz,dur,wave,gain,end=hz){
 let src=ac.createOscillator(),env=ac.createGain();
 src.type=wave;src.frequency.setValueAtTime(hz,when);
 src.frequency.exponentialRampToValueAtTime(end,when+dur*.72);
 env.gain.setValueAtTime(0,when);env.gain.linearRampToValueAtTime(gain,when+.006);
 env.gain.exponentialRampToValueAtTime(.0001,when+dur);
 src.connect(env).connect(bus);src.start(when);src.stop(when+dur)
}
function hiss(bus,when,hz,dur,gain){
 let src=ac.createBufferSource(),eq=ac.createBiquadFilter(),env=ac.createGain();
 src.buffer=noise;eq.type='bandpass';eq.frequency.value=hz;
 env.gain.setValueAtTime(gain,when);env.gain.exponentialRampToValueAtTime(.0001,when+dur);
 src.connect(eq).connect(env).connect(bus);src.start(when);src.stop(when+dur)
}
function chime(notes,step){
 if(ac&&!muted)notes.forEach((f,i)=>note(fxBus,ac.currentTime+i*step,f,.37,'triangle',.115))
}
function fanfare(win){
 if(!ac||muted)return;
 // Leave the downbeat clear for the recorded result themes.
 if(prefs.music&&takes.has(63)){
  if(win)playTake(63,.6,1+rand(.08));
  else playTake(60,.33,.84);
  return
 }
 let w=ac.currentTime;
 drum(fxBus,'thud',w,.26);
 voice(fxBus,'roundBass',w,win?38:35,.84,.2);
 (win?[54,57,61,64,69]:[54,57,62,61]).forEach((m,i)=>
  voice(fxBus,'felt',w+i*.098,m,1.3,.18))
}
// Short cues stay distinct under music. Launch and contact have separate envelopes.
function weaponSound(id){
 if(!ac||muted)return;
 let now=ac.currentTime;
 function bend(hz,end,d=.18,delay=0,wave='triangle',amp=.17){note(fxBus,now+delay,hz,d,wave,amp,end)}
 function air(hz,d=.18,gain=.15,delay=0){hiss(fxBus,now+delay,hz,d,gain)}
 // Play the signature recording first. The shorter cues below double as
 // fallbacks for items used while the effects bank is still loading.
 const signatures={0:120,8:121,11:122,13:123,14:124,21:126,22:127,1:52,2:78,3:76,4:53,5:77,7:54,9:55,10:56,12:75,15:79,17:58,18:49,19:125,20:57,23:74};
 const gain=({0:.28,8:.21,11:.35,21:.28,22:.53})[id]??.55;
 if(signatures[id]&&playTake(signatures[id],gain,.94+rand(.12)))return;
 const accents={16:45};
 if(accents[id])playTake(accents[id],.44,.93+rand(.14));
 switch(id){
 case 23:bend(530,220,.1);bend(690,270,.14,.14);break;
 case 0:chime([330,660,494,988,1320],.042);break;
 case 1:for(let j=0;j<3;j++){air(490,.11,.26,j*.11);bend(227,62,.16,j*.11)}break;
 case 2:for(let j=0;j<5;j++)bend(396+j*60,110,.12,j*.05);break;
 case 3:air(1700,.38);bend(230,740,.34);break;
 case 4:bend(230,55,.31);air(350,.27,.3);break;
 case 5:bend(510,970);bend(610,1300,.23,.15);break;
 case 24:case 6:bootImpact(id===6?.96:.79);break;
 case 7:for(let j=0;j<7;j++)bend(450+j*77,150,.08,.033*j);break;
 case 8:chime([784,988,1175,1568],.09);break;
 case 9:air(4200,.32);chime([659,831,1245],.065);break;
 case 10:bend(241,60,.15,0,'sine',.33);air(450,.1);break;
 case 11:if(playTake(20,.68))break;air(800,.67,.34);bend(88,850,.6);break;
 case 12:for(let j=0;j<3;j++)bend(880,390,.1,j*.105);break;
 case 13:chime([880,1109,1318,1109,880],.07);break;
 case 14:bend(300,720,.16);air(2600,.23);break;
 case 15:chime([440,554,659,830,659,880],.085);break;
 case 16:bend(155,790,.44);air(2300,.42);break;
 case 17:for(let j=0;j<3;j++)bend(890+j*120,240,.26,j*.055);break;
 case 18:bend(460,1500,.28,0,'sine');bend(880,2100,.16,.12,'sine');break;
 case 19:bend(170,60,.32);bend(250,72,.19,.16);break;
 case 20:bend(200,36,.42,0,'sawtooth',.1);air(950,.34,.29);break;
 case 22:playTake(20,.54);chime([523,784,1046,1568],.055);break;
 case 21:bend(550,930,.22);bend(660,1100,.22,.18);break
 }
}
function impactSound(id){
 if(!ac||muted)return;
 if(takes.has(22)){hitFoley(id);return}
 let freq=[160,95,180,350,88,410,135,264,825,530,110,330,740,988,280,660,500,950,480,82,165,540,220,220,116][id];
 tone(freq,.24,'triangle',.2,freq*.32);
 hiss(fxBus,ac.currentTime,3*freq+450,.26,.23);
 if(id===6)chime([523,784,1046],.075)
}
let crowdNode;
function crowdSound(){
 if(!ac||crowdNode)return;
 const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),a=b.getChannelData(0);
 let v=0;for(let i=0;i<a.length;i++)a[i]=v=v*.91+.09*(Math.random()*2-1);
 let src=ac.createBufferSource();src.buffer=b;src.loop=true;crowdNode=ac.createGain();crowdNode.gain.value=0;
 src.connect(crowdNode).connect(fxBus);src.start()
}

let rumble,squeal,squealGain,lastBump=-1,lastLandmarkLap=-1,lastGear=0,passAfter=0;
function resetRaceAudio(){
 pickRaceSongs();lastLandmarkLap=-1;lastGear=0;lastBump=-1;passAfter=3
}
function raceCue(event,index=0,total=me?.run?.total||0){
 if(!ac||muted||!prefs.fx)return;
 let now=ac.currentTime,tonic=themes[course].root;
 function pitched(name,notes,delay=.07,level=.2,d=.21){
 notes.forEach((n,i)=>voice(fxBus,name,now+i*delay,tonic+n,d,level))
 }
 switch(event){
 case 'ready':
 if(playTake(100,.29,.9))break;
 note(fxBus,now,478,.18,'square',.068);
 note(fxBus,now,955,.13,'triangle',.087);break;
 case 'go':
 if(playTake(101,.34,.72)){playTake(100,.3,1.76,.04);break}
 note(fxBus,now,956,.46,'square',.067);
 pitched('felt',[0,7,12],.058,.195);
 drum(fxBus,'crash',now,.1);break;
 case 'hop':playTake(60,.27,1.6+rand(.24));note(fxBus,now,185,.105,'triangle',.135,495);break;
 case 'block':if(playTake(110,.34,.91))break;pitched('bell',[19,12],.044,.14);hiss(fxBus,now,2300,.14,.08);break;
 case 'charged':if(playTake(102,.23,1.28))break;pitched('bell',[7,14],.052,.16);break;
 case 'item':
  if(!alternate('pickup',[61,62],.47,.065))pitched('pan',[7,12,16,19],.041,.21);
  break;
 case 'hoop':
  playTake(43,.42,.79+index*.13);
  if(index===3)playTake(44,.52);
  break;
 case 'coin':
 // Keep a rising five-note run even as the type of bell changes.
 const run=floor(max(0,total-1)/5);
 if(!playTake([16,40,42,41][run%4],.47,2**(([0,0,2,4,7,9][index]||0)/12)))pitched('bell',[[0,7,9,12,14,19][index]],0,.195,.22);
 if(index===5){playTake(44,.4,.97+rand(.06));hiss(fxBus,now,1300,.42,.14)}break;
 case 'pad':
 if(alternate('pad',[20,45,46],.68,.078))break;
 hiss(fxBus,now,1030,.42,.19);note(fxBus,now,117,.32,'triangle',.18,695);
 note(fxBus,now+.04,175,.32,'triangle',.12,1040);break;
 case 'jump':
 if(playTake(129,.41,1.08+rand(.1))){playTake(88,.16,.83,.08);break}
 note(fxBus,now,170,.33,'triangle',.17,775);pitched('pan',[0,7,12],.065,.115);break;
 case 'land':
 playTake(60,.52,.82+rand(.32));
 drum(fxBus,'kick',now,.26);hiss(fxBus,now,440,.15,.17);
 drum(fxBus,'tom',now+.04,.135,.16,.76);break;
 case 'lap':if(course===14||course===13)playTake(63,.43);if(playTake(105,.28,.84))break;pitched('felt',[7,14],.12,.17,.48);break;
 case 'final':
 if(playTake(105,.34,1.09)){playTake(63,.36,1.13);break}
 [0,.13,.26].forEach((d,i)=>drum(fxBus,'snare',now+d,.16,0,1+i*.17));
 pitched('felt',[0,7,14,15],.092,.16,.58);break;
 case 'bump':
 if(clock-lastBump<.55)break;
 lastBump=clock;if(alternate('brush',[22,48,51],.16,.17))break;drum(fxBus,'tom',now,.24,-.12,.85);hiss(fxBus,now,720,.12,.21);break
 }
}
// [sector, recording] for each lap. Keep the tram at the tram stop,
// the flyover at Airport Bend and the dog at its kennel.
const landmarksByLap=[
 [[3,65],[4,64],[3,64]], [[1,66],[5,66],[3,66]],
 [[1,67],[2,66],[5,64]], [[1,64],[4,65],[3,64]],
 [[1,66],[2,75],[3,66]], [[1,65],[3,64],[2,65]],
 [[1,69],[3,65],[2,69]], [[3,68],[2,64],[4,65]],
 [[1,66],[2,66],[5,66]], [[1,59],[3,68],[4,59]],
 [[1,70],[2,70],[4,70]], [[1,71],[4,65],[5,71]],
 [[2,72],[1,66],[3,72]], [[1,73],[3,63],[4,73]],
 [[1,63],[3,73],[4,63]], [[4,74],[1,66],[4,74]]
];
function scenerySound(){
 const lap=me.lap, sector=floor(mod(me.s,L)*6/L);
 const cue=landmarksByLap[course]?.[lap];
 if(!cue||clock<3||lap===lastLandmarkLap||sector!==cue[0])return;
 const id=cue[1],level=id===73?.18:id===63?.45:.29;
 if(playTake(id,level,.92+rand(.16)))lastLandmarkLap=lap
}
function coinPitch(c=me){
 const {lastCoinAt,total:collected}=c.run;
 // A brief rev settles onto the permanent speed gain. A row of coins
 // refreshes one envelope so rapid pickups never stack into a squeal.
 const age=clock-lastCoinAt;
 const rev=age<.65?(collected%5===0 ? .047 : .031)*Math.exp(-age/.165):0;
 return coinMultiplier(c)*(1+rev)
}
function motorMix(now,racing,speed,ease){
 const other=racing&&split.active?cars[1]:null;
 if(other)speed=me.done?other.v:other.done?me.v:(speed+other.v)/2;
 const space=clamp((now-bootTime-.065)/.18,.54,1);
 const rolling=racing&&count<=0;
 const onGrass=rolling&&(abs(me.x)>61&&!me.air&&!me.done||other&&!other.done&&abs(other.x)>61&&!other.air);
 const spray=rolling&&weather.wet&&!onGrass&&(!me.air||other&&!other.air);
 const roadRate=clamp(speed/topSpeed,0,1);
 loopMix(103,spray?.105*weather.wet*roadRate:0,.66+roadRate*.4,ease);
 loopMix(104,onGrass?.25*roadRate:0,.72+roadRate*.42,ease);
 const breeze=state==='match'?abs(match.play.wind)/47:racing?weather.gust:0;
 loopMix(89,.116*breeze,.88+.16*breeze,ease);
 let gear=speed<63?0:speed<123?1:speed<174?2:3;
 let rpm=speed-[0,45,89,123][gear];
 let throttle=racing&&(auto||padThrottle()||down('ArrowUp','KeyW'))&&!padBrake()&&!down('ArrowDown','KeyS');
 if(other)throttle=(!me.done&&padThrottle(me)&&!padBrake(me))||(!other.done&&padThrottle(other)&&!padBrake(other));
 let rev=racing&&(count>0?throttle:me.air>0||other?.air>0);
 let f=40+rpm*.74+gear*5+(rev?24+8*sin(14*clock+count*11):0)+(me?.boost||other?.boost?13:0);
 let pitch=racing?coinPitch():1;
 if(other&&!other.done)pitch=me.done?coinPitch(other):(pitch+coinPitch(other))/2;
 ease(engine.frequency,pitch*(f+1.3*sin(now*39)+.7*sin(now*21)));
 const load=clamp(speed/90+(rev?.35:0),0,1);
 loopMix(17,racing?.27*(1-load):0,(.88+load*.4)*pitch,ease);
 loopMix(18,racing?space*load*(throttle?.34:.23):0,clamp(.58+f*.006,.65,1.52)*pitch,ease);
 ease(volume.gain,racing&&!(loops.has(17)&&loops.has(18))?(throttle?.066:.041)*(1+.065*sin(now*31)):0);
 let sliding=racing&&(me.skidding||other?.skidding);
 loopMix(19,sliding?.4:0,.84+speed*.0015+.065*min(1,me?.drift||0)+.021*sin(clock*9),ease);
 ease(skid,sliding&&!loops.has(19)?.154:0);
 ease(squeal.frequency,820+speed*1.52+65*sin(29*now)+31*sin(47*now));
 ease(squealGain.gain,sliding&&!loops.has(19)?.032:0);
 ease(wind,racing?((me.boost?.17:.033)+.016*weather.gust+.027*weather.wet)*speed/topSpeed+.017*weather.rain:0);
 ease(rumble,onGrass&&!loops.has(104)?.16*roadRate:0);
 const stands=state==='match'?(match.shot?.scored?.42:.16):state==='debut'?(goalCheer?.46:kicked?.075:.2):racing&&course===14?(me.cheer||other?.cheer?.34:0)+.23+.067*sin(t*4)+.16*weather.finale:0;
 loopMix(23,stands*space,.98,ease);ease(crowdNode.gain,loops.has(23)?0:stands);
 if(!racing||muted||!prefs.fx||count>0)return;
 if(gear>lastGear&&throttle)hiss(fxBus,now,450,.071,.079);
 lastGear=gear;
 scenerySound();
 if(clock>passAfter)for(let c of cars){
 if(c===me||c.done||abs(c.s-me.s)>8||abs(c.v-speed)<25||abs(c.x-me.x)>40)continue;
 let side=c.x>me.x?.62:-.62;
 playTake(59,.29,c.v>speed?1.25:.94);drum(fxBus,'open',now,.046,side,.44);
 voice(fxBus,'drive',now,41,.24,.047,side);
 passAfter=clock+1.9;break
 }
}
function soundtrack(){
 if(!ac)return;
 let now=ac.currentTime,racing=state==='race';
 // Keep the automation queue bounded over long sessions.
 let ease=(v,n)=>{v.cancelScheduledValues(now);v.setTargetAtTime(n,now,.034)};
 ease(fxBus.gain,muted?0:prefs.fx*.4);

 const podium=state==='end'||state==='result';
 const duck=state==='debut'?(goalCheer?.52:.12):state==='match'?(match.shot?.16:.45):
  racing&&count>0?0:racing&&clock<.68?.58:podium?.76:state==='pause'?.37:state==='brief'?.68:1;
 ease(songBus.gain,muted?0:prefs.music*.27*duck*clamp((now-bootTime-.075)/.18,.50,1));
 motorMix(now,racing,me?.v||0,ease);
 const id=sceneSong();
 if(id!==songId){
  songId=id;themeBuffer=null;themeFailed=false;pulse=0;nextNote=now;
  if(podium)fadeOutSong(now)
 }
 if(muted||!prefs.music)return;
 requestRecording(id);
 if(racing&&count>0)return;
 if(!themeFailed){playRecording();return}
 nextNote=max(now,nextNote);
 while(nextNote<now+.135)nextNote+=scoreTick(id<16?id:racing?course:15,pulse++,racing?me.lap:0,nextNote)
}
