// Original 24 kHz mono instrument samples. Generate once per audio context,
// then change playback rate, envelope and pan for individual notes.
const samples={};
const bankJob=generateBank();
let bankReady=false;
function prepareAudio(){
 if(!bankReady&&window.AudioBuffer)bankReady=bankJob.next().done
}
function makeBank(){while(!bankReady)bankReady=bankJob.next().done}
function* generateBank(){
 const rate=24000;
 let seed=13;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function bake(name,seconds,render,base=60){
 let buffer=window.AudioBuffer?new AudioBuffer({length:round(rate*seconds),sampleRate:rate,numberOfChannels:1}):ac.createBuffer(1,round(rate*seconds),rate),v=buffer.getChannelData(0),peak=.01;
 for(let i=0;i<v.length;i++){v[i]=render(i/rate,i);peak=max(peak,abs(v[i]))}
 for(let i=0;i<v.length;i++)v[i]=round(v[i]/peak*min(1,(v.length-i)/240)*1024)/1024;
 samples[name]={buffer,base}
 }
 const decay=(u,k)=>Math.exp(-k*u);
 const pitch=m=>tau*440*2**((m-69)/12);
 bake('felt',2.5,u=>{
  let x=pitch(60)*u;
  return (sin(x+1.3*decay(u,12)*sin(2.003*x))+.33*sin(x*1.004)+.14*decay(u,4)*sin(3*x))*decay(u,2.55)
 });
 yield;
 bake('haze',3.4,u=>{
  let x=pitch(60)*u;
  return (sin(x)+.65*sin(.996*x)+.6*sin(1.005*x)+.23*sin(2*x))*min(1,u*8)*decay(u,.92)
 });
 yield;
 bake('roundBass',1.8,u=>{
  let x=pitch(36)*u;
  return Math.tanh(1.4*sin(x)+.44*sin(2*x)+.31*decay(u,9)*sin(3*x))*decay(u,1.8)
 },36);
 yield;
 bake('thud',.48,u=>Math.tanh(1.55*sin(tau*(50*u+3.8*(1-decay(u,46)))))*decay(u,11));
 let lowNoise=0;
 bake('rim',.31,u=>{
  let r=random();lowNoise+=.46*(r-lowNoise);
  return .38*sin(tau*191*u)*decay(u,34)+lowNoise*(decay(u,19)+.5*decay(abs(u-.016),160))
 });
 bake('sand',.15,u=>{let r=random(),v=r-lowNoise;lowNoise=r;return v*decay(u,41)});
 yield;
 for(let name of ['horn','reed','pan','bell','organ','drive','pulse','keys','bass']){
 let base=name==='bass'?40:60,f=tau*440*2**((base-69)/12);
 bake(name,1.75,u=>{
 let v=sin(u*tau*5.6)*min(1,max(0,u-.11)*6);
 let x=f*u+.19*v,a=decay(u,9),b=decay(u,3.5);
 switch(name){
 case 'horn':{
 // Two slightly detuned horns, a fast scoop and a brassy attack.
 x+=1.1*decay(u,95);
 let y=x*1.0035;
 return min(1,u*72)*(.71+.29*a)*(sin(x)+.59*sin(y)+(.57+.23*a)*sin(2*x)+.42*sin(3*y)+.23*sin(4*x)+.18*a*sin(6*x))
 }
 case 'reed':return min(1,u*65)*(.74+.26*a)*(sin(x)+.5*sin(3*x)+.15*sin(5*x)+.18*a*sin(2*x)+.04*random()*a);
 case 'pan':return b*(sin(x+.62*a*sin(x*2.01))+.49*sin(2.008*x)+.28*a*sin(x*3.94)+.16*a*sin(5.132*x));
 case 'bell':return decay(u,2)*(sin(x)+.39*a*sin(2.78*x)+.22*a*sin(5.46*x)+.24*sin(2.003*x));
 case 'organ':return (.8+.2*cos(33*u))*(sin(x)+.4*sin(2*x)+.45*sin(3*x)+.15*sin(x*4.01)+a*.32*sin(x*6));
 case 'drive':return Math.tanh((1.4+b)*(sin(x+.32*b*sin(2*x))+.35*sin(x*2.006)+.42*sin(x*1.498))) * decay(u,.67);
 case 'pulse':return .78*sin(x)+.35*sin(2*x+sin(u*14))+.34*sin(3*x)+.14*sin(5*x)+.08*sin(7*x);
 case 'keys':return decay(u,2.4)*(sin(x+1.15*a*sin(x*2))+.27*sin(x*2.005)+.17*a*sin(4*x));
 case 'bass':return decay(u,1.42)*(sin(x+.5*decay(u,90))+.49*sin(2*x)+.26*b*sin(3*x)+.18*a*sin(5*x)+.14*random()*decay(u,98))
 }
 },base);yield
 }
 let last=0;
 bake('kick',.42,u=>sin(tau*54*u-15*decay(u,49))*decay(u,11)+random()*.28*decay(u,270));
 bake('tom',.36,u=>sin(tau*126*u-6*decay(u,42))*decay(u,12)+random()*.22*decay(u,100));
 yield;bake('snare',.33,u=>{
 let r=random(),wire=r-.42*last;last=r;
 return (.72*sin(1190*u-4*decay(u,62))+.34*sin(2030*u))*decay(u,24)+wire*decay(u,16)
 });
 for(let [name,d,k] of [['hat',.09,61],['open',.28,14],['crash',1.1,4.7]]){
 bake(name,d,u=>{
 let r=random(),high=r-last;last=r;
 return decay(u,k)*(.72*high+.12*sin(25139*u)+.19*sin(28151*u)+.15*sin(31271*u))
 })
 }
}
function sample(bus,name,w,rate,duration,amp,pan){
 let source=ac.createBufferSource(),v=ac.createGain();
 source.buffer=samples[name].buffer;source.playbackRate.value=rate;
 let end=w+min(duration,source.buffer.duration/rate);
 v.gain.setValueAtTime(0,w);v.gain.linearRampToValueAtTime(amp,w+.003);
 v.gain.setValueAtTime(amp,max(w+.004,end-.032));v.gain.linearRampToValueAtTime(0,end);
 source.connect(v);
 if(pan&&ac.createStereoPanner){
 let balance=ac.createStereoPanner();balance.pan.value=pan;
 v.connect(balance).connect(bus)
 }else v.connect(bus);
 source.start(w);source.stop(end)
}
function drum(bus,name,w,amp,pan=0,rate=1){sample(bus,name,w,rate,2,amp,pan)}
function voice(bus,name,w,midi,duration,amp,pan=0){
 sample(bus,name,w,2**((midi-samples[name].base)/12),duration,amp,pan)
}
