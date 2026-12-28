const settings=[
 ['GRANITE ISLAND','Penguin Pier','Causeway','sky0','penguin','shade','#277f9d','#b77850','#f4b360','JETTY|TIDEPOOL|ISLAND|GRANITE|ROCK POINT|RETURN'],
 ['HAHNDORF','Berry Bends','Farm lanes','sky1','berry','apple','#94b849','#95513d','#ff6275','FARM GATE|PICKERS|THE SHED|BERRY LANE|MAIN STREET|JAM JAR'],
 ['COORONG','Kite Coast','Sand drifts','sky0','kite','bush','#edc079','#ce9052','#ffdb58','KITE BEACH|PELICAN BAY|NORTH DUNE|LAGOON|SALT FLATS|CAMP'],
 ['PORT ADELAIDE','Wharf Dash','Dockyards','sky2','crate','crane','#378797','#465876','#ff9957','LIGHTHOUSE|THE DOCKS|SHIPYARD|CRANE ALLEY|CONTAINER ROW|MARKET'],
 ['GLENELG','Jetty Shuffle','Seafront','sky0','hoop','palm','#efd187','#8493a8','#76e4ff','JETTY ROAD|TOWN HALL|THE BAY|TRAM STOP|ESPLANADE|THE SQUARE'],
 ['BOTANIC PARK','Canopy Leap','Garden jumps','sky1','flower','gum','#387856','#679e88','#91ed84','ROSE GATE|FIG WALK|BAMBOO|GLASSHOUSE|PALM AVENUE|LILY POND'],
 ['ADELAIDE CITY','Grid Rush','Night streets','sky2','tower','lamp','#36466a','#312d58','#f388fc','NORTH TCE|EAST END|RUNDLE|VICTORIA SQ|KING WILLIAM|RIVERBANK'],
 ['CENTRAL MARKET','Laneway Lunch','Narrow stalls','sky2','stall','crate','#945a4c','#ad7458','#ff9854','GROTE ST|FRUIT ROW|BAKERY|SPICE LANE|CHEESE CORNER|ARCADE'],
 ['SEMAPHORE','Neon Carousel','Fairground','sky0','wheel','lamp','#42316d','#624791','#ff72ba','THE PIER|FUN FAIR|WALTZER|LIGHT SHOW|KIOSK|THE WHEEL'],
 ['MURRAY BRIDGE','Paddle Run','River crossings','sky1','boat','gum','#53a49c','#746355','#ffd68b','WHARF|BACKWATER|FERRY|OLD BRIDGE|REED BEDS|BOAT RAMP'],
 ['WEST LAKES','Captain Run','Footy drills','sky2','footy','palm','#599041','#486f59','#ff8853','CHANGE ROOMS|CENTRE|THE POCKET|THE FLANK|WING|THE RACE'],
 ['ADELAIDE OVAL','Final Siren','Grand final','sky2','post','post','#248253','#429757','#ffd758','WESTERN STAND|THE HILL|SCOREBOARD|EASTERN STAND|RIVERBANK|MEMBERS']
];
// Each row is a separate closed course. Coordinates in hundreds of road units.
const layouts=[
 '4,16 11,16 16,15 18,12 17,7 13,4 8,4 4,7 2,12',
 '4,16 10,16 16,16 18,13 14,10 16,6 12,3 8,6 4,4 2,7 5,11 2,14',
 '5,17 15,17 18,14 15,9 18,4 14,2 10,6 7,10 5,6 2,7 3,12 2,15',
 '4,17 14,17 17,16 17,12 12,12 12,8 17,7 17,3 7,3 3,5 4,9 7,12 3,14',
 '4,16 11,16 16,14 18,10 15,7 11,8 12,4 7,2 3,5 6,8 3,10 2,13',
 '5,17 11,17 14,14 18,13 17,9 14,7 15,3 11,2 9,6 5,4 2,7 4,10 9,11 7,14 3,14',
 '5,17 15,17 18,15 18,6 15,3 11,3 11,7 7,7 7,3 3,3 2,10 6,12 12,11 13,14 5,14 2,16',
 '5,17 16,17 18,14 13,12 17,9 17,4 13,4 12,8 9,10 8,5 5,2 2,5 4,9 2,13',
 '5,17 12,17 17,14 18,10 15,7 12,11 8,12 10,7 15,4 11,2 6,4 2,7 4,11 2,14',
 '4,17 12,17 18,15 15,11 17,7 14,3 10,3 7,7 4,3 2,6 4,10 11,9 12,13 6,13 2,15',
 '4,17 10,17 14,14 18,16 18,11 14,9 17,5 13,2 9,5 5,2 2,5 6,9 3,11 8,13 3,14'
];
const ovalPts=Array.from({length:40},(_,j)=>[1024-514*cos(j*tau/40),1024-733*sin(j*tau/40)]);
settings.forEach(([name,title,desc,sky,prop,extra,land,road,color,areas],i)=>{
 let points=i===11?ovalPts:layouts[i].split(' ').map(pair=>pair.split(',').map(n=>+n*100));
 routes.push({name,title,desc,sky,prop,extra,land,road,color,sectors:areas.split('|'),points})
});
function themeRoad(ctx,stamp,band){
 let r=routes[course];
 band(0,L,142,r.color);band(0,L,137,white,[12,16]);band(0,L,122,ink);band(0,L,116,r.road);band(0,L,2,'#fff3b980',[21,24]);
 for(let s=0;s<L;s+=8)stamp(s,0,()=>{
 ctx.fillStyle='#ffffff18';ctx.fillRect(0,rand(112)-56,6,2);
 ctx.fillStyle='#10112f24';ctx.fillRect(0,rand(110)-55,9,2);
 if([3,12].includes(course)){ctx.fillStyle='#4b284c77';ctx.fillRect(0,-57,1,114)}
 });
 for(let s=0,j=0;s<L;s+=53,j++){
 let kind=j%5===0?r.prop:j%2?r.extra:r.prop;
 let side=j%2?-1:1;
 if(course===3&&j%3!==0||course===12&&j%4!==0)kind='post';
 let h=({penguin:36,kite:98,crate:54,crane:114,tower:150,boat:81,flower:41,berry:52,wheel:130,palm:82,post:22})[kind]||72;
 if(kind==='tower'){kind='tower'+floor(j/2)%4;h=kind==='tower2'?57:95+floor(j/2)*47%65}
 if(kind==='footy'){kind=j%6?'gum':'footy';h=kind==='gum'?78:24}
 if(kind==='hoop')h=33;
 if(kind==='berry')h=26;
 if(kind==='kite')h=56;
 if(kind==='lamp')h=57;
 if(kind==='wheel'&&j%8!==0){kind=j%4?'stall':'palm';h=kind==='stall'?48:75}
 scenery.push({...pos(s,side*(kind==='post'?74:kind.startsWith('tower')?152+rand(45):111+rand(43))),kind,h});
 if(j%3===0)scenery.push({...pos(s,-side*96),kind:[3,12].includes(course)?'post':'bush',h:22})
 }
}
