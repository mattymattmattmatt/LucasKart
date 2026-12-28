// Rounded racing circuits. Adjacent corners share tangent points. Sample at
// equal distance so driving speed is independent of control point spacing.
const plans=[
 '4,16 13,17 18,14 17,9 12,10 16,3 6,2 2,6 6,11 2,13',
 '4,17 16,17 18,11 10,12 17,4 10,2 3,5 8,9 2,12',
 '3,17 12,17 18,17 19,11 18,4 15,2 12,2 12,6 12,11 8,12 6,9 7,2 1,2 1,9 1,14',
 '5,17 12,17 17,16 19,13 16,8 12,3 9,1 6,4 2,10 1,14',
 '4,17 10,18 16,17 18,13 15,10 18,6 16,2 12,2 10,6 8,3 4,2 1,6 5,10 2,13',
 '5,16 16,18 18,10 12,4 6,2 2,7 9,10 2,13',
 '4,17 12,17 17,17 18,13 18,8 14,8 12,11 8,11 8,7 14,6 15,2 8,2 3,2 2,7 2,13',
 '3,15 9,17 15,18 18,14 16,11 11,10 8,9 9,6 16,6 14,1 6,2 2,6 1,11',
 '6,17 13,17 17,14 18,9 15,4 10,2 4,3 1,8 3,11 7,10 10,7 13,9 10,13 4,13 2,16',
 '4,17 17,17 17,3 11,3 10,10 3,9 2,15',
 '4,17 10,18 16,17 18,13 14,11 10,12 8,9 12,7 17,8 18,4 14,2 8,3 4,2 1,7 2,13',
 '4,16 10,17 17,16 18,8 14,2 5,3 2,9 10,10 7,13',
 '5,17 12,17 17,16 19,13 16,10 12,10 9,8 12,5 11,2 6,2 2,5 4,8 7,11 2,13',
 '3,16 9,15 15,18 18,14 18,8 15,4 11,1 7,3 9,8 6,10 2,7 1,12'
];
function roundRoute(r,i){
 let pts=i===14?r.points:plans[i].split(' ').map(v=>v.split(',').map(k=>100*k));
 let raw=[],length=0;
 for(let j=0;j<pts.length;j++){
 let a=pts[j],b=pts[(j+1)%pts.length],c=pts[(j+2)%pts.length];
 for(let k=0;k<200;k++){
 let u=k/200,v=1-u;
 raw.push([0,1].map(q=>b[q]+.5*(v*v*(a[q]-b[q])+u*u*(c[q]-b[q]))))
 }}
 // Round off any remaining local pinches without changing the Oval.
 if(i!==14)for(let pass=0;pass<3;pass++){
 let n=raw.length;
 raw=raw.map((p,j)=>p.map((v,k)=>(2*v+raw[(j+83)%n][k]+raw[mod(j-83,n)][k])/4))
 }
 for(let pass=0;pass<=(i===14?0:5);pass++){
 if(pass){
 let n=raw.length;
 raw=raw.map((p,j)=>p.map((v,k)=>(2*v+raw[(j+80)%n][k]+raw[mod(j-80,n)][k])/4))
 }
 if(i!==14&&pass===5)for(let k of [0,1]){
 let low=min(...raw.map(p=>p[k])),high=max(...raw.map(p=>p[k]));
 let span=k===i%2?[1530,1654,1570,1280,1560,1480,1550,1570,1654,1560,1654,1654,1470,1654,0,1450][i]:1654;
 for(let p of raw)p[k]=1024-span/2+(p[k]-low)*span/(high-low)
 }
 length=0;raw.push(raw[0]);
 let samples=[];
 for(let j=1;j<raw.length;j++){
 let [x,y]=raw[j-1],dx=raw[j][0]-x,dy=raw[j][1]-y,d=hypot(dx,dy);
 while(samples.length<length+d){
 let u=(samples.length-length)/d;samples.push({x:x+u*dx,y:y+u*dy})
 }
 length+=d
 }
 raw=samples.map(p=>[p.x,p.y]);r.line=samples
 }
 r.points=r.line.filter((_,j)=>j%100===0).map(p=>[p.x,p.y])
}
routes.forEach(roundRoute);
