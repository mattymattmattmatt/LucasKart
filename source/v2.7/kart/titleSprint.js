// Head-on camera for the centre lane. Distances are measured from the
// tyre contact patch. The nose reaches the lens ahead of the cockpit.
function centreKart(scale,roll,spring,surge){
 const parts=workshop.fittedSet(16),finish=parts?.[0]??finishFor(16);
 const base=finish?finishes[finish][1]:'#ed347b',lamp=parts?.[6]?workshop.lamps[parts[6]]:'#ffdb7d';
 const trim=parts?.[2]?finishes[parts[2]][2]:'#ffce38';
 const edge='#13102c',ivory='#fff7dc',purple='#6328bc';
 function fill(x,y,u,v,...stops){
  const c=g.createLinearGradient(x,y,u,v);
  stops.forEach((col,i)=>c.addColorStop(i/(stops.length-1),col));return c
 }
 const chrome=fill(0,-19,0,-6,'#ffefb2','#fffdf3','#96b3da','#39436b','#efe5dd');
 function enamel(y,h){return fill(0,y,0,y+h,'#fff5fe',base,base,'#992457','#381444')}
 function path(s,c,outline=edge,w=1.45){
  const p=new Path2D(s);
  if(c){g.fillStyle=c;g.fill(p)}
  if(outline){g.lineWidth=w;g.strokeStyle=outline;g.stroke(p)}
 }
 function glint(s,c=ivory,w=1.15){path(s,null,c,w)}
 function sides(draw){for(let side of [-1,1]){g.save();g.scale(side,1);draw();g.restore()}}
 function tyre(){
  const shape=new Path2D('M50 -34Q51 -52 60 -52H71Q81 -52 81 -32V-17Q81 0 74 0H57Q49 0 49 -15Z');
  g.save();
  g.fillStyle=fill(49,0,81,0,'#07091b','#262540','#393550','#23243a','#14192c','#080e20','#625777');g.fill(shape);
  g.strokeStyle=edge;g.lineWidth=2;g.stroke(shape);g.clip(shape);
  wash(g,49,-52,33,53,['#ffc482cf','#51486d80','#191a3200','#06071cbd','#04051b']);
  for(let n=0;n<11;n++){
   const a=(n+roll)*Math.PI/11,y=-26-26*cos(a);
   g.save();g.translate(65,y);g.scale(1,sin(a));
   glint('M-17 -1L-10 1L-4 -2M4 -2L10 1L17 -1','#05061ab5',1.4);
   glint('M-16 0L-10 2L-4 -1M5 -1L10 2L17 0','#d8d5f15a',.65);g.restore()
  }
  for(let x of [54,62,68,76]){
   line(x,-50,x,-2,'#080a1e',1.6);line(x-.9,-48,x-.9,-14,'#fff3f64c',.6)
  }
  g.restore()
 }
 g.save();g.lineJoin=g.lineCap='round';
 // Wing, seat, tie rods and suspension.
 g.save();g.translate(0,spring);
 path('M-67 -75Q0 -67 67 -75L64 -62L0 -54L-64 -62Z',enamel(-75,19));
 sides(()=>{
  path('M44 -67L39 -40H49L51 -69Z',fill(39,0,51,0,ivory,'#5e6187','#292647'));
  path('M39 -70L72 -79L68 -59L37 -56Z',enamel(-78,23));
  path('M41 -67L70 -75L69 -70L41 -62Z',trim,null);
  glint('M41 -69L71 -78')
 });
 path('M-44 -43Q-47 -83 -27 -83H27Q47 -83 44 -43Z','#433547');
 g.restore();
 sides(()=>{
  glint('M38 -29L64 -19M37 -18L58 -32',edge,6);
  glint('M38 -29L64 -19M37 -18L58 -32','#a0b7e1',2);
  tyre()
 });
 g.translate(0,spring);
 // Separate driver and wheel travel keeps the hands planted over bumps.
 const rear=1/(1+.087*max(0,scale-1)),size=91-(5-bessicaAge())*3;
 g.save();g.translate(0,-61);g.scale(rear,rear);
 g.translate(sin(t*1.87),sin(t*3.34)-surge*3-(5-bessicaAge())*2);g.rotate(.019*sin(2.6*t));
 g.drawImage(expression(16,blinkFrame(16,t+5.92)),-size*.52,5-size,size,size);g.restore();
 glint('M-29 -50C-29 -94 29 -94 29 -50',edge,7);
 glint('M-28 -61C-24 -88 24 -88 28 -61','#4c4765',3);
 glint('M-4 -80H4',trim,3);
 sides(()=>{
  path('M20 -62Q15 -70 23 -75Q34 -80 38 -68L36 -59L28 -56Z',fill(21,-75,26,-57,ivory,'#ffc289','#bd6553'));
  path('M20 -68Q22 -77 31 -75L37 -71L35 -66L24 -70Z',base,null);
  glint('M22 -71Q24 -75 31 -74');
  glint('M21 -65L26 -67M23 -62L28 -64','#9d4e3e',.9);
  path('M39 -32Q43 -66 73 -58Q84 -54 85 -34C75 -51 57 -47 47 -35Z',enamel(-59,22));
  glint('M46 -48Q66 -67 81 -49',ivory,1.4);
  glint('M54 -48Q70 -55 78 -46',trim,1.8)
 });
 path('M-53 -28Q-52 -62 -27 -67Q0 -72 27 -67Q52 -62 53 -28L46 -11H-46Z',enamel(-69,54),edge,1.8);
 path('M-13 -68Q0 -70 13 -68L19 -14H-19Z',ivory,null);
 path('M-10 -68H-2V-15H-15Z',purple,null);
 path('M2 -68H10L15 -15H2Z',trim,null);
 glint('M-40 -59Q-26 -70 -4 -68M4 -68Q26 -70 40 -59',ivory,1.6);
 path('M-51 -41Q-42 -56 -16 -49Q0 -45 16 -49Q42 -56 51 -41L49 -27Q0 -15 -49 -27Z',fill(0,-54,0,-24,'#211433','#211e39','#090d20'));
 glint('M-49 -44Q-39 -55 -19 -50M49 -44Q39 -55 19 -50','#ffa8b1',1);
 sides(()=>{
  for(const [r,c] of [[13,edge],[11.8,fill(0,-49,0,-25,ivory,'#7788ad','#dbe9ef')],[10,edge],[8.7,fill(0,-46,0,-29,'#fffdeb',lamp,'#f08242')],[6,ivory]])oval(33,-37,r,r,c);
  glint('M26 -40Q28 -45 34 -45','#fff',1.7)
 });
 path('M-55 -26Q0 -17 55 -26L59 -12Q0 0 -59 -12Z',enamel(-26,23),edge,1.7);
 path('M-54 -22Q0 -13 54 -22L55 -17Q0 -8 -55 -17Z',trim,null);
 path('M-58 -14Q0 -5 58 -14L63 -10Q0 1 -63 -10Z',chrome);
 glint('M-58 -14Q0 -5 58 -14');
 oval(0,-38,19,19,edge);oval(0,-38,17.4,17.4,ivory);oval(0,-38,15.2,15.2,purple);oval(0,-38,14.3,14.3,ivory);
 g.fillStyle=edge;g.font='italic 1000 24px Arial,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillText('5',0,-30);
 sides(()=>{
  const a=.53+surge*.43;
  glow(g,33,-37,24,22,lamp,a);glow(g,33,-37,37+24*surge,2.1,'#fffacf',a)
 });
 g.restore()
}
