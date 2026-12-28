let course=0;
const routes=[
 {name:'ENCOUNTER BAY',title:'Cabin Circuit',desc:'Coastal mix',color:aqua},
 {name:'ADELAIDE HILLS',title:'Orchard Run',desc:'Tight hairpins',color:'#ffb05c',
 points:[[460,1660],[950,1660],[1560,1650],[1790,1430],[1640,1190],[1090,1260],[880,1100],[1070,890],[1640,920],[1810,615],[1540,275],[1080,330],[875,595],[670,370],[320,265],[210,540],[530,825],[315,1130],[210,1430]],
 sectors:['ORCHARD GATE','APPLE ROW','SWITCHBACK','VINEYARD','LOFTY LOOKOUT','GUM GROVE']},
 {name:'LOCKLEYS',title:'Torrens Sprint',desc:'Fast riverside',color:'#c6adff',
 points:[[440,1640],[990,1640],[1640,1620],[1810,1400],[1660,1150],[1770,780],[1540,490],[1160,500],[850,250],[380,250],[200,550],[410,845],[970,905],[1040,1140],[620,1260],[220,1250],[210,1500]],
 sectors:['OVAL STRAIGHT','AIRPORT BEND','RIVER TRAIL','LINEAR PARK','BRIDGE RUN','WEST BEACH RD']}
];
function record(){try{return +localStorage['lucaskart.road.v2.'+(course+1)]||0}catch{return 0}}
function choose(i){course=mod(i,circuitCount());best=record();menuTick()}
function turnPage(delta){
 const next=mod(floor(course/3)+delta,Math.ceil(circuitCount()/3));
 choose(min(circuitCount()-1,next*3+course%3))
}
function decorate(ctx,stamp,band){
 let hills=course===1;
 function strip(lo,hi,w,color){band(lo*L,hi*L,w,color)}
 if(hills){
 strip(.25,.40,111,'#a45c42');strip(.255,.395,104,'#cd8760');
 for(let i=0;i<490;i++)stamp(L*(.26+rand(.13)),rand(102)-51,()=>{ctx.fillStyle='#ae674c';ctx.fillRect(0,0,5,2)});
 }else{
 for(let s=.27*L;s<.49*L;s+=3)stamp(s,187,()=>{ctx.fillStyle='#17788a';ctx.fillRect(-4,-95,9,190);ctx.fillStyle='#2fb5bb';ctx.fillRect(-4,-89,9,178);ctx.fillStyle='#91ebdd';ctx.fillRect(0,rand(170)-85,6,2)});
 strip(.67,.73,153,'#264265');strip(.67,.73,132,'#8e96ab');
 for(let j=.67*L;j<.73*L;j+=20)for(let a of [-1,1])scenery.push({...pos(j,a*74),kind:'post',h:23})
 }
 for(let s=0,i=0;s<L;s+=46,i++){
 let side=i%2?1:-1,f=s/L;
 if(!hills&&f>.27&&f<.49)side=-1;
 if(!hills&&f>.66&&f<.74)continue;
 let kind=hills?(f<.34?'apple':f<.64?'vine':i%3?'gum':'pine'):(f<.25?'house':f<.54?'gum':i%4?'palm':'house');
 scenery.push({...pos(s,side*(128+rand(34))),kind,h:({apple:74,gum:106,house:62,vine:38,palm:92,pine:125})[kind]});
 if(i%3===0&&(hills||f<.26||f>.5))scenery.push({...pos(s,-side*104),kind:'bush',h:22})
 }
}
