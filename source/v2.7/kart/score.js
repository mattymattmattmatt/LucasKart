// Original instrumental score. Each row sets tempo, tonic, beat, harmony and picking order.
const themes=[
 [110,38,0,'01230143','31202132'],[122,33,1,'10321403','02312103'],
 [116,36,2,'04132013','21031201'],[102,40,3,'21432010','13020123'],
 [124,35,1,'40134123','32102101'],[128,34,2,'03142013','02031321'],
 [114,37,0,'13042130','23101230'],[120,32,3,'23104130','10231021'],
 [126,36,1,'01034153','30210123'],[132,38,2,'41304120','01321230'],
 [118,35,0,'23012304','31021203'],[128,33,1,'14231053','10320213'],
 [136,39,2,'00134013','21302013'],[124,37,3,'41230143','32120102'],
 [140,36,2,'01430123','03212301'],[89,38,3,'12034103','12032102']
].map(([bpm,low,beat,chords,pick])=>({bpm,low,beat,chords,pick,root:low+24}));
// Bass and four upper voices, with shared tones across changes.
const voicings=[[0,15,19,22,26],[-4,12,15,19,22],[3,14,19,22,26],
 [-2,12,17,19,22],[5,15,20,24,27],[7,14,17,22,26]];
const beats=[
 [[0,6,10],[0,3,7,10,14],[2,7,12]],
 [[0,4,8,12],[2,6,9,11,14],[0,6,10]],
 [[0,7,10],[0,6,10,13],[3,8,14]],
 [[0,9],[0,7,9,14],[0,7,11]]
];
function scoreTick(id,tick,lap,w){
 const {bpm,low,beat,chords,pick}=themes[id],step=15/bpm;
 const bar=(tick>>4)%32,j=tick%16,final=lap===2;
 const [kicks,bass,pluck]=beats[beat],space=bar>=16&&bar<20&&!final;
 const chord=voicings[chords[(bar>>1)%8]],root=low+chord[0];
 const t=w+(j%2?step*(beat===3?.15:.07):0);
 if(!space||j===0){
  if(kicks.includes(j))drum(songBus,'thud',w,.47);
  if(j===4||j===12)drum(songBus,'rim',t,j===12?.235:.2,-.08,beat===3?.87:1);
  if(j%4===2||j%4===3&&(final||bar%4===3))
   drum(songBus,'sand',t,j%2?.035:.078,j%2?-.32:.28,j%2?1.22:.94);
  if(bar%4===3&&j===15)drum(songBus,'rim',t,.065,.23,1.15);
 }
 let b=bass.indexOf(j);
 if(b>=0&&(!space||!j)){
  let length=(bass[b+1]??16)-j;
  voice(songBus,'roundBass',t,root+(b===2&&bar%2?12:0),step*(length-.26),b===2?.21:.31)
 }
 if(!j||j===10&&bar%2&&!space){
  for(let k=1;k<5;k++){
   voice(songBus,space||bar%8<4?'haze':'felt',t+k*.009,low+chord[k]+12,
    step*(j?5:bar%2?9:15),j?.062:.089,(k-2.5)*.28)
  }
 }
 let n=pluck.indexOf(j);
 if(n>=0&&(bar%4!==3||final)&&(!space||n===1)){
  let index=+pick[(bar*3+n)%8]+1;
  let pitch=low+chord[index]+(index===1||bar%8===6?24:12);
  voice(songBus,'felt',t,pitch,step*4,n===0?.155:.113,.22);
  voice(songBus,'felt',t+step*3,pitch,step*3,.046,-.47)
 }
 return step
}
