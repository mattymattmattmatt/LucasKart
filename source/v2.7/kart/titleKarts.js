// The title cars use a closer lens than the race. Keep the wheel faces,
// driver, chassis and fairing in separate layers so each can move independently.
const coverCars=new Map();
function coverCar(id){
 const parts=workshop.fittedSet(id),n=parts?.[0]??finishFor(id);
 const key=id+'/'+variant(id)+'/'+(parts?.join('.')??n);
 if(coverCars.has(key))return coverCars.get(key);
 const blue=id===1;
 const base=n?finishes[n][1]:blue?'#1465ea':'#009566';
 const stripe=parts?.[2]?finishes[parts[2]][2]:blue?'#ffb922':'#ffda49';
 const flash=blue?'#ef3c2b':'#ed3726';
 const lamp=parts?.[6]?workshop.lamps[parts[6]]:'#ffdb7d';
 const edge='#100f26',pearl='#fff4d7',d=2;
 let p;
 function layer(draw,w=250,h=186){
  const a=surface(w*d,h*d);p=a.getContext('2d');p.scale(d,d);
  p.lineCap=p.lineJoin='round';draw();return a
 }
 function mix(a,b,k){
  const rgb=s=>[1,3,5].map(c=>parseInt(s.slice(c,c+2),16));
  return '#'+rgb(a).map((v,i)=>round(v*(1-k)+rgb(b)[i]*k).toString(16).padStart(2,'0')).join('')
 }
 function fade(x,y,u,v,...colors){
  const r=p.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));return r
 }
 function render(path,c,l=edge,w=1.6){
  if(c){p.fillStyle=c;p.fill(path)}
  if(l){p.strokeStyle=l;p.lineWidth=w;p.stroke(path)}
 }
 function path(s,...args){render(new Path2D(s),...args)}
 function shine(s,c=pearl,w=1){path(s,null,c,w)}
 function ring(x,y,a,b,...args){let q=new Path2D();q.ellipse(x,y,a,b,0,0,tau);render(q,...args)}
 function metal(y,h){return fade(0,y,0,y+h,'#fffdda','#b9dbea','#485787','#18203a','#95c0d2','#e9ab7c')}
 const light=mix(base,'#bafaff',.65),shade=mix(base,'#070528',.58),dark=mix(base,edge,.78);
 function enamel(x,y,u,v){return fade(x,y,u,v,light,base,base,shade,dark)}
 function vent(x,y){
  p.save();p.translate(x,y);p.transform(1,.25,-.29,1,0,0);
  for(let j=0;j<3;j++){shine('M0 0H15','#ffffff73',3.5);shine('M0 -1H15',edge,2.5);p.translate(1,4)}
  p.restore()
 }
 const rear=layer(()=>{
  // Aluminium rear wing with separate end plates and two upright supports.
  path('M21 64L37 111H54L40 63ZM78 55L84 92H94L91 55Z',metal(60,36));
  path('M6 62L94 49L126 56L38 73Z',enamel(0,52,2,72));
  path('M6 62L94 49L93 54L8 68Z',shade);
  shine('M11 62L92 50','#fffaca',1.4);
  path('M2 55L36 62L44 82L17 76Z',enamel(5,55,3,78));
  path('M6 59L33 64L36 70L10 64Z',stripe,null);
  path('M14 68L38 73L39 77L17 72Z',flash,null);
  shine('M6 56L34 62','#ffefbd',1.2);
  path('M38 118L155 91L225 120L190 153L121 164L35 139Z',edge);
  path('M57 126L96 89L171 81L208 99L108 144Z',shade);
  // Bucket seat and steering column
  path('M47 108C48 86 51 64 69 61L90 63L137 106L98 124Z',fade(65,66,87,121,'#948998','#30253b','#0a1023'));
  shine('M55 78Q58 56 86 63',stripe,2.4);
  path('M141 106L153 91L177 113L165 121Z','#151936')
 });
 const wheel=layer(()=>{
  // The axle points down and left. Brass lip and tread rotate independently.
  p.translate(42,38);
  path('M-14 -25L5 -34C32 -41 45 -1 33 20Q29 26 20 28L-5 34Z',fade(0,-36,0,32,'#ffe9ac','#877583','#474a68','#222638','#12182b','#070a19','#151025'),edge,2);
  for(let j=0;j<4;j++){
   let x=-11+5.1*j,y=-28-j*1.75;
   shine('M'+x+' '+y+'c25 -7 36 37 20 54','#060b1cc0',1.45);
   shine('M'+(x+1)+' '+(y+.6)+'c12 -3 21 8 24 21','#c6daff55',.72)
  }
  for(let i=0;i<8;i++){
   let a=i*.34-1.35,x=17+18*cos(a),y=-3+30*sin(a);
   shine('M'+(x-10)+' '+(y+4)+'l6 -4l4 .6l2 -2','#090c1daa',1.2)
  }
  p.rotate(-.12);
  ring(-10,3,24,31,fade(-20,-29,-5,35,'#a59092','#484864','#1c2130','#0d0f20','#282236'),edge,1.7);
  ring(-10,3,21,28,null,'#101021',1);
  ring(-10,3,19.6,26,null,parts?.[5]>1?workshop.treads[parts[5]]:'#8c849a',.78);
  ring(-10,3,16.6,22,metal(-18,42),edge,1);
  ring(-10,3,14.8,20,'#101022',stripe,1.4);
  shine('M-25 -8Q-16 -27 -3 -16','#ffe7a1',1.65)
 },84,76);
 const spokes=layer(()=>{
  p.translate(22,22);
  let count=[5,13,0,5,4,10,6,8][parts?.[4]||0];
  if(!count)ring(0,0,19,19,metal(-20,40));
  for(let i=0;i<count;i++){
   p.rotate(tau/count);
   path(count>8?'M-1 0L-1 -19L1 -19L1 0Z':'M-3 0L-4 -18Q-2 -20 5 -18L2 -14L2 0Z',fade(-4,-6,4,-6,'#a24d28',stripe,'#fffbcb','#b26d29'),null)
  }
  ring(0,0,8,8,base,edge,1.5);ring(0,0,5,5,metal(-4,10),edge,.9);
  ring(0,0,2,2,edge,null)
 },44,44);
 const shell=layer(()=>{
  path('M43 96L71 85L104 108L192 87Q216 85 230 111L176 140L80 131L68 126Q67 105 43 96Z',enamel(42,88,37,123));
  // The steering wheel is partly buried behind the nose.
  p.save();p.translate(146,94);p.rotate(.21);
  ring(0,0,23,17,null,'#080b1a',7);ring(0,0,23,17,null,'#504658',1.2);
  shine('M-17 -12Q0 -25 16 -12','#eebc94',1.55);
  shine('M-20 -2L0 7L21 -3',edge,5);shine('M-20 -2L0 7L21 -3','#8693aa',2);
  ring(0,6,6,5,'#efaf47',edge,2);p.restore();
  // Forearm, elasticated cuff and driving gloves
  const sleeve=blue?'#fff3da':'#114d3e';
  path('M69 87C81 65 95 86 103 90L119 85L125 103Q78 123 69 87Z',fade(86,78,95,111,mix(sleeve,pearl,.42),sleeve,mix(sleeve,edge,.52)));
  if(blue)shine('M92 86L82 104M107 91L98 107','#91482a',5);
  shine('M81 80Q90 79 100 90','#ffefbd',1.3);
  path('M109 88L119 84L126 101L115 106Z',shade);
  shine('M113 87L120 102',stripe,2.4);
  for(let [x,y,k] of [[160,80,.82],[120,83,1]]){
   p.save();p.translate(x,y);p.scale(k,k);p.rotate(-.22);
   path('M-2 12C-7 8 -5 0 1 -3Q16 -12 21 1L21 7Q21 12 17 12Q17 19 5 16Z',fade(1,-6,7,17,'#ffffed','#ffe9ba','#e49b60','#904435'),edge,1.45);
   shine('M18 11L13 10M18 6L14 5M18 1L14 1','#9d5336',1);
   path('M1 -3Q11 -8 15 -5L10 3L4 4L-2 2Z',base,null);shine('M2 -4L9 -5',pearl,1.6);p.restore()
  }
  // Near sidepod, sill and fasteners
  path('M50 100L94 109Q115 116 134 108L134 159L68 142Q70 115 50 100Z',enamel(60,98,54,146));
  path('M59 108L128 122L108 140L66 121Z',stripe,null);
  path('M63 113L116 127L94 130L65 118Z',flash,null);
  path('M68 136L110 147L111 154L67 142Z',metal(130,22));
  shine('M50 100L96 110Q113 114 134 109','#fffddf',2);
  vent(73,118);
  path('M8 116Q5 92 31 86Q62 77 78 117L61 107Q30 84 8 116Z',enamel(32,84,32,108));
  shine('M14 99Q43 69 68 103',pearl,1.8);
  path('M189 94Q225 67 242 113L232 105Q222 85 198 106Z',enamel(209,84,209,105));
  // Bonnet with twin pinstripes and low wraparound bumper
  path('M102 123Q138 87 173 90Q213 84 233 112L239 134L231 144L153 164L106 153Z',enamel(154,87,171,157),edge,2.1);
  path('M112 117Q147 85 187 91Q215 92 227 109Q184 99 122 127Z',fade(145,94,161,122,light,base,shade),null);
  path('M141 98Q156 91 174 92L203 107L203 146L178 152L174 114Z',pearl,null);
  path('M148 96L159 93L189 109L193 149L184 150L180 113Z',flash,null);
  path('M162 93L169 92L199 108L200 147L196 148L192 110Z',stripe,null);
  shine('M129 110Q173 72 224 102','#fff9cb',1.45);
  path('M140 132Q168 109 222 105L233 116L233 126Q185 145 145 147Z','#171b31');
  shine('M145 128Q165 113 219 106',light,1.45);
  for(let [x,y,r] of [[163,130,11.5],[220,116,9.1]]){
   ring(x,y,r,r+1,metal(y-r,2*r),edge,1.4);
   ring(x,y,r*.79,r*.81,fade(x,y-r,x,y+r,'#ffffed',lamp,'#ea6729'),edge,1.2);
   ring(x-.6,y-1,r*.48,r*.54,'#fffde1',null);
   shine('M'+(x-r*.62)+' '+y+'l5 -4','#fff',1.5)
  }
  path('M140 149Q179 148 237 126L241 139Q227 157 146 166Z',enamel(174,139,180,165),edge,1.7);
  path('M148 154Q209 145 239 132L239 137Q212 151 154 160Z',stripe,null);
  path('M143 163Q213 152 241 136L245 141Q237 154 149 171Z',metal(153,16));
  shine('M157 163Q211 155 242 139','#fff6c8',1.5);
  p.save();p.translate(191,123);p.transform(.9,-.24,.06,1,0,0);
  ring(0,0,17.7,17.7,pearl,edge,2);
  ring(0,0,15.3,15.3,null,shade,.87);
  if(blue)p.scale(-1,1);
  p.fillStyle=edge;p.font='italic 1000 23px Arial,sans-serif';p.textAlign='center';
  p.fillText(blue?'2':'7',0,8.2,23);p.restore()
 });
 const arch=layer(()=>{
  path('M89 142Q86 116 109 108Q145 93 158 128L149 125C128 105 102 119 89 142Z',enamel(122,104,127,135),edge,2);
  shine('M93 125Q113 88 153 116','#fff7d8',1.85);
  shine('M97 126Q119 102 144 115',stripe,2);
  path('M104 112Q111 104 129 106Q118 110 104 112Z','#fff9c5',null)
 });
 const a=surface(250*d,186*d),ctx=a.getContext('2d');
 ctx.scale(d,d);ctx.imageSmoothingQuality='high';
 function roll(x,y,k,theta){
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.drawImage(wheel,-42,-38,84,76);
  ctx.rotate(-.12);ctx.translate(-10,3);ctx.scale(.732,1);ctx.rotate(theta);
  ctx.drawImage(spokes,-22,-22,44,44);ctx.restore()
 }
 function draw(theta,tilt,spring,time){
  ctx.clearRect(0,0,250,186);
  roll(211,122,.81,theta);
  ctx.save();ctx.translate(0,spring);ctx.drawImage(rear,0,0,250,186);ctx.restore();
  roll(44,123,.93,theta);
  ctx.save();ctx.translate(0,spring);
  const size=blue?103:109;
  ctx.save();ctx.translate(99+sin(time*2.1+id)*.9,104+sin(time*2.8+id)*1.18);
  ctx.rotate(.022*sin(time*2.3+id)+tilt);
  ctx.drawImage(expression(id,blinkFrame(id,time+id*.37)),-size*.51,4-size,size,size);
  ctx.restore();ctx.drawImage(shell,0,0,250,186);ctx.restore();
  roll(119,144,1,theta);
  ctx.drawImage(arch,-6,spring,250,186);
  return a
 }
 const car={draw,lamp,base,accent:parts?.[8]?workshop.flames[parts[8]]:blue?'#56bbff':'#47ffba'};
 if(coverCars.size>=4)coverCars.delete(coverCars.keys().next().value);
 coverCars.set(key,car);return car
}
