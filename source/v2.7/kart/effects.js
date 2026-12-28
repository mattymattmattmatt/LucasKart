powers.push(
 ['TWIN TURBO','Fire twice for two speed bursts.'],
 ['RICOCHET','Three discs bounce off the verges.'],
 ['BUBBLE GUARD','Block hits for five seconds.'],
 ['OIL SLICK','Leave a spinning trap behind you.'],
 ['SHOCKWAVE','Zap nearby karts in all directions.'],
 ['VACUUM','Draw coins in from across the track.']
);
let sparks=[];
const hues=[aqua,'#76ff79',red,aqua,'#ff879e','#ffc3d9',gold,'#ffb134',gold,red,'#ff9445',aqua,white,'#ff90bc','#efadff','#e582ff',aqua,'#ff804c','#66cfff','#9d80ff',gold,'#fa8afe'];
function roll(c){
 let trailing=cars.filter(b=>b.s>c.s).length>3;
 let bag=trailing?[16,16,17,18,20,21]:[16,17,18,19,19,20,21];
 c.item=rand(1)<.44?special(c.id):bag[floor(rand(bag.length))];
 // A vacuum has nothing to collect past the last available coin.
 if(c.player&&c.item===21&&!c.run.coins.some(o=>!o.taken&&(c.lap<2||o.s>=c.s-2*L)))c.item=16;
 c.charges=c.item===16?2:1;
}
function burst(c,col,n=15,id=null){
 for(let i=0;i<n;i++){
 let a=rand(tau),v=rand(44)+10;
 sparks.push({kind:'spark',id,index:i,s:c.s,x:c.x,ds:cos(a)*v,dx:sin(a)*v,up:rand(45)+10,age:0,col:i%4?col:white})
 }
}
function coinGlints(c){
 for(let side of [-1,1])for(let j=0;j<3;j++){
 sparks.push({kind:'spark',coin:true,s:c.s+2*j,x:c.x+side*(6+j),ds:c.v*.68,
 dx:side*(6+rand(10)),up:10+j*8,age:0})
 }
}
function fxStep(dt){
 sparks=sparks.filter(f=>{
 f.s+=f.ds*dt;f.x+=f.dx*dt;f.age+=dt;return f.age<.57
 })
}
function spark(f,x,y,k){
 let r=(1-f.age/.57)*k*2;
 y-=k*(5+f.up*f.age-57*f.age*f.age);
 if(f.coin){
 let size=r*.72;
 glow(g,x,y,size*2,size*2,'#ffcc39',.75);
 line(x-size,y,x+size,y,'#fff7ae',size*.27);
 line(x,y-size*1.5,x,y+size*1.5,white,size*.3);return
 }
 if(f.id!==null){
 if(f.index%5===0){icon(f.id,x,y,r*3.4);return}
 if([3,4,5,7,12,18,19].includes(f.id)){oval(x,y,r,r*.6,f.col);return}
 if([6,8,13,20].includes(f.id)){star(x,y,r);return}
 }
 box(x-r,y-r*.3,2*r,r*.6,f.col);box(x-.3*r,y-r,.6*r,r*2,f.col)
}
function pickup(o,x,y,k){
 let z=t*3.4+o.s,sz=6.6*k;
 oval(x,y,7*k,1.7*k,'#0a193672');g.save();
 g.translate(x,y-10*k+sin(z)*k*1.6);g.rotate(.16*sin(z));
 glow(g,0,0,sz*1.9,sz*1.9,'#81ffee',.8);
 // The atlas's question box and Bessie's Fetch ability have separate artwork.
 const art=course===15?img.tennis:img.gear23;
 g.drawImage(art,-sz*1.2,-sz*1.2,sz*2.4,sz*2.4);
 for(let j=0;j<3;j++){let a=z+j*tau/3;box(cos(a)*sz*1.45,sin(a)*sz*1.45,k,k,white)}
 g.restore()
}

// One roll each for each driver and the AI pack per row per lap. Separate
// lap masks keep a lapped kart from restocking the leaders' weapons.
function placeItems(){
 for(let fraction of L<5100?[.31,.68]:[.177,.443,.873]){
 let row={1:0,2:0,pack:0};
 for(let lane of [-1,0,1])boxes.push({
 s:round(fraction*L),x:lane*36+rand(8)-4,row,taken:0,passed:new Set()
 })
 }
}
function canCollect(b,c,lap=c.lap){
 let bit=1<<lap;
 // The pass set belongs to this lap only, even when looking past the gantry.
 return !(b.taken&bit)&&!(b.row[c.player||'pack']&bit)&&(lap!==c.lap||!b.passed.has(c))
}
function collectItem(b,c){
 let human=!!c.player,bit=1<<c.lap;
 b.passed.add(c);
 if(!human&&rand(1)<(story?.83-stage*.031:.43))return;
 b.row[c.player||'pack']|=bit;b.taken|=bit;
 roll(c);burst(c,hues[c.item]);c.hold=true;c.delay=1.2+rand(2.5);
 if(human){raceCue('item');say(powers[c.item][1],c)}
}
