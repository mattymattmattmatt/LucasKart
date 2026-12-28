// Sheet boundaries follow the painted silhouettes, leaving no grid margins.
const horizons=[0,1,2,0,1,3,2,0,1,3,3,4,2,2,4];
function cutArt(sheet,x,y,w,h,matte=false){
 const tile=surface(w,h),ctx=tile.getContext('2d');
 ctx.drawImage(sheet,x,y,w,h,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h),v=data.data;
 for(let j=0;j<v.length;j+=4){
 let a=v[j+3];
 if(matte){
 const pale=min(v[j],v[j+1],v[j+2]);
 a=min((a-176)*4,(236-pale)*7)
 }
 v[j+3]=(a-22)*1.13
 }
 ctx.putImageData(data,0,0);return tile
}
function sceneArt(){
 const sceneryCells=[
 ['pine',16,0,268,307],['bush',309,49,307,249],['gum',630,0,315,308],['palm',954,0,290,314],
 ['apple',0,312,311,316],['vine',326,340,284,264],['hut',629,330,302,271],['shade',949,330,302,285],
 ['stall',1,639,303,283],['rail',319,651,307,270],['lamp',737,625,91,315],['wheel',948,622,303,316],
 ['crane',13,942,275,312],['tower',367,955,195,295],['boat',630,1020,296,193],['house',944,975,310,270]
 ];
 for(let [name,...rect] of sceneryCells)img[name]=cutArt(img.roadside,...rect);
 for(let [i,name] of ['penguin','berry','kite','crate','hoop','flower','footy','beacon','turn'].entries()){
 img[name]=cutArt(img.landmarks,(i%3)*418,floor(i/3)*418,416,416,true)
 }
 for(let i=0;i<4;i++)img['tower'+i]=i===2?img.house:img.tower;
 const cols=[0,251,499,746,1000,1254],rows=[0,257,511,759,1004,1254];
 for(let i=0;i<25;i++){
 let x=i%5,y=floor(i/5);
 img['gear'+i]=cutArt(img.treasures,cols[x]+1,rows[y]+1,cols[x+1]-cols[x]-2,rows[y+1]-rows[y]-2)
 }
 const bands=[0,160,308,445,579,724];
 for(let j=0;j<5;j++){
 const a=surface(skyWidth,108),p=a.getContext('2d');
 p.imageSmoothingQuality='high';
 p.drawImage(img.panorama,0,bands[j]+2,2172,bands[j+1]-bands[j]-4,0,0,skyWidth+114,108);
 // Crossfade the adjoining ends so the pan wraps as the kart turns.
 let seam=surface(114,108),q=seam.getContext('2d');
 q.drawImage(img.panorama,2058,bands[j]+2,114,bands[j+1]-bands[j]-4,0,0,114,108);
 q.globalCompositeOperation='destination-in';
 let fade=q.createLinearGradient(0,0,114,0);fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');
 q.fillStyle=fade;q.fillRect(0,0,114,108);p.drawImage(seam,0,0);
 img['horizon'+j]=a
 }
 img.bay=surface(640,360);
 img.bay.getContext('2d').drawImage(img.lookout,0,0,640,360);
 for(let i=0;i<14;i++){
 let a=surface(512,119),p=a.getContext('2d');
 p.drawImage(img['horizon'+horizons[i]],skyOffset(i),0,620,108,0,0,512,119);
 let kind=['shade','apple','house',...settings.map(r=>r[4])][i];
 p.drawImage(img[kind],20,39,82,82);img['sky'+i]=a
 }
}
function skyOffset(i){return [210,515,750,1020,125,1320,470,795,902,802,1220,1320,225,989,0,435][i]}
function trackFurniture(){
 if(course===14)return;
 let extras=['beacon','hut','gum','beacon','stall','house','palm','house','gum','tower','house','wheel','gum','house',null,'pickets'];
 for(let i=0;i<L;i+=184){
 let side=i%368?-1:1;
 if(i%552===0||[6,9,10].includes(course)){
 scenery.push({...pos(i,side*216),h:course===9?156:89,kind:extras[course]})
 }
 let corner=wrapAngle(tangent(i+80)-tangent(i));
 if(abs(corner)>.18){
 let outer=-Math.sign(corner);
 for(let j=0;j<3;j++)scenery.push({...pos(i+j*40,outer*95),kind:course===9?'lamp':'rail',h:course===9?44:18})
 }
 }
}
// Fit props to the nearest road edge, including neighbouring sections of track.
function fitScenery(){
 for(let i=scenery.length-1;i>=0;i--){
 const o=scenery[i],im=img[o.kind];
 if(!im||o.kind==='turn')continue;
 let d2=Infinity;
 for(let j=0;j<path.length;j+=10){
 let q=path[j];d2=min(d2,(q.x-o.x)**2+(q.y-o.y)**2)
 }
 let room=Math.sqrt(d2)-73;
 if(room<5){scenery.splice(i,1);continue}
 o.h=min(o.h,room*1.82*im.height/im.width);
 if(o.h<7)scenery.splice(i,1)
 }
}
