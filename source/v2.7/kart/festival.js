// Each circuit gets a fly-through section and a separate three-hoop racing line.
// The line switches sides on the second lap and has a different finish on lap three.
const festivals=[
 ['Regatta Pier',3390,'sails','#f35736','#fff6db',[-28,-10,18]],
 ['Balloon Valley',.12,'balloons','#df4146','#ffbf36',[22,0,-24]],
 ['Torrens Crossing',.70,'truss','#388876','#ffe29b',[-30,0,30]],
 ['Penguin Parade',.18,'sails','#3489af','#ffb451',[0,24,12]],
 ['Orchard Fair',.32,'lanterns','#b3372d','#ffce54',[28,5,-18]],
 ['Kite Festival',.62,'kites','#175991','#ff714b',[-20,10,28]],
 ['Container Wharf',.27,'truss','#bf5238','#f6b134',[32,16,-12]],
 ['Surf Carnival',.10,'sails','#0f9dbc','#ffe952',[-18,-28,-6]],
 ['Blossom Walk',.52,'garden','#c0517c','#ffdce4',[12,-14,-26]],
 ['Electric Mile',.15,'neon','#e958aa','#68fbff',[-34,-8,16]],
 ['Lantern Lane',.44,'lanterns','#dc3431','#ffb841',[0,27,4]],
 ['Midnight Fair',.65,'neon','#9462ff','#ffbf50',[24,-4,-30]],
 ['River Viaduct',.84,'truss','#894339','#ffc86f',[-13,12,30]],
 ['Goal Square',.71,'goals','#193d65','#efb837',[30,14,-15]],
 ['The Roar',.94,'crowd','#88193b','#ffcb37',[-24,4,28]]
];
let spans=[],hoops=[];
function festivalLayout(ctx,stamp){
 const [,zone,style,c,d,lanes]=festivals[course];
 const mid=zone>1?zone:zone*L;
 const count=style==='neon'?9:style==='truss'?7:5;
 spans=Array.from({length:count},(_,j)=>{
 const s=mid+(j-(count-1)*.5)*(style==='neon'?56:93);
 return {...pos(s,0),s,j,kind:'span',left:pos(s,-76),right:pos(s,76)}
 });
 // Paint each structure into the road texture so the reflections and shadows
 // follow the same perspective as the tarmac, including around a curve.
 if(style!=='crowd')for(let o of spans)stamp(o.s,0,()=>{
 if(style==='neon'){
 for(let side of [-1,1]){
 const shine=ctx.createLinearGradient(0,0,0,side*76);
 shine.addColorStop(0,d+'00');shine.addColorStop(1,d+'a0');
 ctx.fillStyle=shine;ctx.fillRect(-5,0,10,side*76);
 glow(ctx,0,side*68,49,54,c,.76);
 for(let i=0;i<56;i++){
 ctx.fillStyle=(i%2?c:d)+'52';ctx.fillRect(rand(26)-13,side*(25+rand(41)),rand(4),rand(8))
 }
 }
 }else{
 ctx.transform(1,0,.18,1,0,0);
 ctx.fillStyle='#19234137';
 if(style!=='goals')ctx.fillRect(-4,-76,style==='truss'?14:4,152);
 for(let side of [-1,1])ctx.fillRect(-2,side*76,39,4)
 }
 });
 // Prefer open turns where all three targets can be read well in advance.
 let best=-Infinity,centre=0;
 for(let f of [.106,.37,.606,.74,.936]){
 let m=L*f,score=-abs(wrapAngle(tangent(m+164)-tangent(m-164)));
 if(abs(gap(m,mid))<570)score-=1.8;
 for(let r of ramps)if(abs(r.s-m)<210)score-=.44;
 if(score>best){best=score;centre=m}
 }
 hoops=lanes.map((x,j)=>({s:round(centre+(j-1)*154),x,j,kind:'hoopGate',taken:-1}));
 for(let i=coins.length-5;i>=0;i-=5)if(abs(gap(coins[i+2].s,centre))<308)coins.splice(i,5)
}
function hoopLane(o,lap){return lap===1?-o.x:lap===2?festivals[course][5][2-o.j]:o.x}
function flyThrough(c){
 for(let o of c.run.hoops){
 if(o.taken===c.lap||abs(c.s-c.lap*L-o.s)>7||abs(hoopLane(o,c.lap)-c.x)>16)continue;
 o.taken=c.lap;const chain=++c.run.chain;c.run.stats.hoops++;
 burst(c,'#64ffed',12);raceCue('hoop',chain);
 if(chain===3){c.boost=max(c.boost,1.65);say('PERFECT LINE   /   TURBO!',c)}
 else say('FLY THROUGH   '+chain+' / 3',c)
 }
}
function drawHoop(o,x,y,k){
 g.save();g.translate(x,y-15*k);g.scale(k,k);
 oval(0,15,17,1.6,'#1afed878');
 const angle=t*2+o.j;
 for(let [c,w] of [['#153c54',2.45],['#28efcf',1.7],['#fff7c6',.52]]){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(0,0,17,0,tau);g.stroke()
 }
 for(let i=0;i<5;i++){
 let u=17*cos(angle+i*tau/5),v=17*sin(angle+i*tau/5);
 glow(g,u,v,5,5,'#86ffff');oval(u,v,1,1,white)
 }
 g.restore()
}
function festivalSpan(o,cx,cy,dx,dy){
 const [,zone,style,c,d]=festivals[course];
 function anchor(q){
 let x=q.x-cx,y=q.y-cy,z=x*dx+y*dy;
 let k=F/max(9,z);return {x:320+(y*dx-x*dy)*k,k,z}
 }
 const a=anchor(o.left),b=anchor(o.right);
 if(a.z<8&&b.z<8)return;
 // Perspective-correct anchors keep the poles fixed when steering past a span.
 function point(u,h){
 let z=a.z+(b.z-a.z)*u,k=F/max(9,z);
 return [320+((a.x-320)/a.k*(1-u)+(b.x-320)/b.k*u)*k,horizon+(29-h)*k,k]
 }
 function beam(u,v,w,z,col,size){
 const [x,y,k]=point(u,v),[r,s,l]=point(w,z);line(x,y,r,s,col,size*min(6,(k+l)*.5))
 }
 let truss=style==='truss',neon=style==='neon',crowd=style==='crowd',goals=style==='goals';
 for(let u of [0,1]){
 let [x,y,k]=point(u,0);
 if(x<-110||x>750)continue;
 if(crowd){
 for(let j=0;j<13;j++){
 let h=mod(t*14+j*13+o.j*11,60),v=(j*7%39+sin(t*3+j)*7)*(u?-1:1);
 box(x+v*k,y-h*k,1.3*k,2*k,[c,d,white][j%3])
 }
 continue
 }
 let top=goals?94:neon?54:truss?65:77;
 box(x-2.2*k,y-top*k,4.4*k,top*k,ink);
 box(x-1.6*k,y-top*k,3.2*k,top*k,goals?white:c);
 box(x-k,y-top*k,.8*k,top*k,white);
 box(x-2.4*k,y-18*k,4.8*k,18*k,goals?red:deep);
 box(x-2.4*k,y-16*k,4.8*k,3*k,d);
 if(goals||style==='sails'){
 const dir=u?-1:1;
 g.beginPath();g.moveTo(x,y-(top-2)*k);g.lineTo(x+dir*15*k,y-(top-12+sin(t*4+o.j))*k);g.lineTo(x,y-(top-32)*k);g.fillStyle=o.j%2?c:d;g.fill();
 if(course===3)g.drawImage(img.penguin,x-13*k,y-(28+abs(sin(t*3+o.j))*4)*k,26*k,28*k)
 }
 if(neon){box(x-k,y-52*k,2*k,52*k,d);glow(g,x,y-4*k,19*k,6*k,c,.8)}
 }
 if(crowd||goals)return;
 if(truss||neon){
 beam(0,56,1,56,ink,neon?6:12);
 beam(0,56,1,56,c,neon?4:10);
 if(truss)for(let i=0;i<12;i++)beam(i/12,i%2?51:61,(i+1)/12,i%2?61:51,d,1.4);
 beam(0,52,1,52,neon&&floor(t*6)%9===o.j?white:d,neon?2:1);
 for(let u of [0,1])beam(u,36,u?.89:.11,53,c,4);
 return
 }
 const height=u=>71-13*sin(Math.PI*u);
 for(let j=0;j<12;j++){
 const u=(j+.5)/12,h=height(u),[x,y,k]=point(u,h);
 beam(j/12,height(j/12),(j+1)/12,height((j+1)/12),ink,.65);
 if(y<-50||x<-50||x>690)continue;
 let phase=t*3+o.j+j*1.7;
 g.save();g.translate(x,y);g.scale(k,k);g.rotate(.12*sin(phase));
 if(style==='lanterns'){
 line(0,0,0,12,ink,.55);oval(0,6,3.6,5,c,ink,.52);oval(-.65,6,2.1,4.5,d);
 box(-2,1,4,1.3,ink);box(-2,10,4,1.3,ink);glow(g,0,6,10,10,'#ff9939',.62)
 }else if(style==='garden'){
 g.drawImage(img.vine,-9,-6,18,17);g.drawImage(img.flower,-5,3,10,10)
 }else if(style==='kites'&&j%3===0)g.drawImage(img.kite,-7,-10,14,24);
 else{
 g.beginPath();g.moveTo(-5,0);g.lineTo(5,0);g.lineTo(sin(phase)*2,8+sin(phase));g.closePath();g.fillStyle=[c,d,white][j%3];g.fill()
 }
 g.restore()
 }
}
function festivalSky(travel){
 if(course!==1)return;
 for(let i=0;i<5;i++){
 let x=mod(215*i-travel+t*3+55,1024)-40,y=44+sin(i*7+t*.48)*15,r=6+i%3*4;
 line(x-r*.54,y+r*.91,x-r*.2,y+r*1.52,ink,.6);
 line(x+r*.54,y+r*.91,x+r*.2,y+r*1.52,ink,.6);
 oval(x,y,r,r*1.13,i%2?'#26828f':'#d85742');oval(x,y,r*.62,r*1.13,'#ffd874');
 oval(x,y,r*.26,r*1.13,i%2?'#25828a':'#d64a36');glow(g,x-r*.37,y-r*.56,r,r,'#fff8bb',.5);
 box(x-r*.2,y+r*1.47,r*.4,r*.36,'#703f38')
 }
}
