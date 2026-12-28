#include "lk.h"
static const char*const ORD[9]={"","1ST","2ND","3RD","4TH","5TH","6TH","7TH","8TH"};
void segline(float x0,float y0,float x1,float y1,float w){ // thin line as two triangles
  float dx=x1-x0,dy=y1-y0,l=sqrtf(dx*dx+dy*dy);if(l<.3f)return;dx*=w*.5f/l;dy*=w*.5f/l;float a[2]={x0-dy-dx,y0+dx-dy},b[2]={x1-dy+dx,y1+dx+dy},c[2]={x1+dy+dx,y1-dx+dy},d[2]={x0+dy-dx,y0-dx-dy};
  rdpq_triangle(&TRIFMT_FILL,a,b,c);rdpq_triangle(&TRIFMT_FILL,a,c,d);
}
void route_draw(int c,float cx,float cy,float size,float rot,color_t col,float w){
  float sn,cs;fm_sincosf(rot,&sn,&cs);float k=size/256;rdpq_set_prim_color(col);float px=0,py=0;for(int i=0;i<=64;i++){const int8_t*q=ROUTE[c][i&63];float q1=ck(CK_MIRROR)?-q[1]:q[1],x=cx+(q[0]*cs-q1*sn)*k,y=cy+(q[0]*sn+q1*cs)*k;if(i)segline(px,py,x,y,w);px=x;py=y;}
}
static void dot(float x,float y,float r,color_t c){rectc(x-r,y-r+1,2*r,2*r-2,c);rectc(x-r+1,y-r,2*r-2,2*r,c);}
static void minimap(Car*me,float cx,float cy,float size){
  float a=-PI_/2-me->heading,sn,cs;fm_sincosf(a,&sn,&cs);float k=size/2048;
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((PRIM,ENV,TEX0,ENV),(0,0,0,TEX0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_filter(FILTER_BILINEAR);rdpq_set_prim_color(RGB(0xffffff));rdpq_set_env_color(RGB(0x080e26));
  surface_t ms=surface_make(T.map,FMT_IA8,64,64,64);rdpq_tex_upload(TILE0,&ms,NULL);float hs=size*64/70*.5f;float vx_[4][5];static const float qx[4]={-1,1,1,-1},qy[4]={-1,-1,1,1};
  for(int i=0;i<4;i++){float u=qx[i]*hs,v=qy[i]*hs;vx_[i][0]=cx+u*cs-v*sn;vx_[i][1]=cy+u*sn+v*cs;vx_[i][2]=qx[i]>0?64:0;vx_[i][3]=qy[i]>0?64:0;vx_[i][4]=1;}
  rdpq_triangle(&TRIFMT_TEX,vx_[0],vx_[1],vx_[2]);rdpq_triangle(&TRIFMT_TEX,vx_[0],vx_[2],vx_[3]);ui_mode();
#define MP(X,Y,ox,oy) float ox=cx+((X-1024)*cs-(Y-1024)*sn)*k,oy=cy+((X-1024)*sn+(Y-1024)*cs)*k
  {Pos p=pos_at(0,0);MP(p.x,p.y,sx,sy);rectc(sx-3,sy-1,6,2,RGB(0x101c37));rectc(sx-2,sy-1,2,2,RGB(0xffffff));}
  for(int i=NCARS-1;i>=0;i--){Car*c=&cars[i];if(c==me||c->done)continue;Pos p=pos_at(c->s,c->x);MP(p.x,p.y,x,y);if(featured(c)||c->player)dot(x,y,4,c->player?RGB(PCOL[c->player-1]):RGB(0xffdb70));dot(x,y,2.6f,RGB(PAINT[c->id]));}
  Pos p=pos_at(me->s,me->x);MP(p.x,p.y,x,y);rdpq_set_prim_color(RGB(0x101c37));rdpq_triangle(&TRIFMT_FILL,(float[]){x,y-7},(float[]){x+6,y+6},(float[]){x-6,y+6});rdpq_set_prim_color(RGB(PCOL[me->player-1]));rdpq_triangle(&TRIFMT_FILL,(float[]){x,y-5},(float[]){x+4,y+4},(float[]){x-4,y+4});
}
void lights(float x,float y,float s){
  int n=(int)ceilf(count_),lit=count_>0?clampi(3-n,-1,2):3;if(count_>3)lit=-1;
  if(count_<=0&&clock_>.8f)return;if(lit>=0)spr(spLight[lit],x,y,s*.82f,s*.82f);
  if(count_<=0)txt(F_L,C_GREEN,1,x,y+46*s,"GO!");else txt(F_L,C_GOLD,1,x,y+46*s,n>3?"READY":"%d",n);
}
// ---- three and four players: a quarter of the screen each
static void hud_quarter(Car*me,int vx,int vy){ // place, lap and coins sit in the outer corner, so the shared map in the middle hides nothing
  Run*r=&me->run;int lf=!vx,al=lf?0:2,mx=vx+80,rk=race_rank(me),seat=me->player-1;float O=vx+(lf?14:146),Tp=vy+(vy?5:9),B=vy+(vy?109:115);
  if(me->done){txt(F_L,C_GOLD,1,mx,vy+56,"%s",ORD[rk]);char b[16];fmt_time(b,me->finishTime);txt(F_M,C_WHITE,1,mx,vy+74,"%s",b);txt(F_S,PTXT[seat],1,mx,vy+88,"P%d finished!",seat+1);return;}
  txt(F_L,rk==1?C_GOLD:C_WHITE,al,O,Tp+17,"%s",ORD[rk]);txt(F_S,PTXT[seat],al,O,Tp+29,"P%d",seat+1);txt(F_S,C_WHITE,al,O+(lf?15:-15),Tp+29,"LAP %d/3",clampi(me->lap+1,1,3));
  ico(icoCoin,0,O+(lf?5:-5),Tp+37,11);txt(F_S,C_GOLD,al,O+(lf?14:-14),Tp+41,"%d",r->total);
  if(me->hold){panel(mx-11,Tp-2,23,22,RGBA32(12,24,54,205),RGB(me->rollT>0?0xffffff:HUES[me->item>=0?me->item:24]));icon_item(me->rollT>0?(int)(gt*15)*7%25:me->item,mx+.5f,Tp+9,19,gt);if(me->charges>1&&me->rollT<=0)txt(F_S,C_WHITE,2,mx+13,Tp+21,"x%d",me->charges);}
  if(me->magnet>0||me->guard>0||me->sun>0)txt(F_S,C_CYAN,al,O,Tp+53,"%s %d",me->magnet>0?"MAGNET":me->sun>0?"SUN":"GUARD",(int)ceilf(me->magnet>0?me->magnet:me->sun>0?me->sun:me->guard));
  if(count_>0||clock_<.8f)lights(mx,vy+46,.55f);
  else if(absf(me->yaw)>1.16f){txt(F_S,C_RED,1,mx,vy+54,me->yaw>0?"<< TURN LEFT":"TURN RIGHT >>");if(absf(me->yaw)>1.5f)txt(F_S,C_WHITE,1,mx,vy+66,"C-UP  BACK ON TRACK");}
  if(!sv.quiet&&r->noticeLeft>0)txt(F_S,C_GOLD,1,mx+(lf?-4:4),B,"%s",r->notice); // under the kart, clear of the road ahead
  if(me->drift>0){int rd=drift_tier(me->drift);static const uint32_t dc[4]={0x7cebff,0xffc94d,0xff7a45,0xe06bff};static const float dl[5]={0,.78f,1.55f,2.35f,2.4f};float fl=rd==3?1:(me->drift-dl[rd])/(dl[rd+1]-dl[rd]);float w=44,x=mx-w/2,y=B-15;panel(x-2,y-2,w+4,7,RGBA32(10,20,48,215),RGB(dc[rd]));if(rd)rectc(x,y,w,3,RGB(dc[rd-1]));rectc(x,y,w*fl,3,RGB(dc[rd]));}
}
// one map for everybody, where the four views meet
static void shared_map(float cx,float cy,float size){
  float k=size/2048;panel(cx-size/2-2,cy-size/2-2,size+4,size+4,RGBA32(10,18,48,225),RGB(0x40609a));
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((PRIM,ENV,TEX0,ENV),(0,0,0,TEX0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_filter(FILTER_BILINEAR);rdpq_set_prim_color(RGB(0xffffff));rdpq_set_env_color(RGB(0x080e26));
  surface_t ms=surface_make(T.map,FMT_IA8,64,64,64);rdpq_tex_upload(TILE0,&ms,NULL);float h=size*64/70*.5f;__rdpq_texture_rectangle_scaled_fx(TILE0,(int)((cx-h)*4),(int)((cy-h)*4),(int)((cx+h)*4),(int)((cy+h)*4),0,0,63*32,63*32);ui_mode();
  for(int i=NCARS-1;i>=0;i--){Car*c=&cars[i];if(c->done)continue;Pos p=pos_at(c->s,c->x);float x=cx+(p.x-1024)*k,y=cy+(p.y-1024)*k;if(c->player){dot(x,y,3.4f,RGB(0x0a1230));dot(x,y,2.4f,RGB(PCOL[c->player-1]));}else rectc(x-1,y-1,2,2,RGB(PAINT[c->id]));}
}
// portraits shrunk once per race with a box filter, so they stay clean at this size
#define MF 16
static uint8_t mini[NCARS][MF*MF*4] __attribute__((aligned(16)));static float rowY[NCARS];static int rowSnap;
void minis_build(void){
  rspq_wait();rowSnap=1;for(int i=0;i<NCARS;i++){BB*b=face_bb(cars[i].set);int H=b->h<64?b->h:64;
    for(int y=0;y<MF;y++)for(int x=0;x<MF;x++){int r=0,g=0,bl=0,n=0,t=0;for(int v=y*H/MF;v<(y+1)*H/MF;v++)for(int u=x*64/MF;u<(x+1)*64/MF;u++){uint16_t c=b->pal[b->px[v*64+u]];t++;if(c&1){n++;r+=c>>11&31;g+=c>>6&31;bl+=c>>1&31;}}
      uint8_t*o=&mini[i][(y*MF+x)*4];if(n){o[0]=r*255/(31*n);o[1]=g*255/(31*n);o[2]=bl*255/(31*n);}else o[0]=o[1]=o[2]=0;o[3]=n*255/t;}}
  data_cache_hit_writeback(mini,sizeof mini);faces_free();
}
// three players: the spare quarter shows the running order, and the rows slide past each other as places change
static void order_board(float dt){
  float x0=185,y0=126,rh=13.4f;ui_mode();rectc(160,120,160,120,RGB(0x0c1636));rectc(160,120,160,40,RGB(0x101d47));int rk[NCARS],used=0;
  for(int i=0;i<NCARS;i++){int r=race_rank(&cars[i])-1;while(r<NCARS-1&&used>>r&1)r++;used|=1<<r;rk[i]=r;float ty=r*rh;if(rowSnap)rowY[i]=ty;rowY[i]+=(ty-rowY[i])*(1-fm_expf(-9*dt));if(absf(ty-rowY[i])<.4f)rowY[i]=ty;}rowSnap=0;
  for(int r=0;r<NCARS;r++)txt(F_S,r?C_GREY:C_GOLD,2,(int)x0+7,(int)(y0+r*rh+10),"%d",r+1);
  for(int ps=0;ps<2;ps++)for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(!!c->player!=ps)continue;int still=rowY[i]==rk[i]*rh;float y=still?(int)(y0+rowY[i]):y0+rowY[i];
    ui_mode();if(ps){rectc(x0+10,y,111,12,RGB(PCOL[i]));rectc(x0+11,y+1,109,10,RGB(0x24407c));}else rectc(x0+10,y,111,12,RGB(0x182b5c));rectc(x0+12,y+1,15,10,RGB(PAINT[c->id]));
    rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER_TEX);rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);surface_t s=surface_make(mini[i],FMT_RGBA32,MF,MF,MF*4);rdpq_tex_upload(TILE0,&s,NULL);rdpq_texture_rectangle(TILE0,(int)x0+11,(int)y-4,(int)x0+11+MF,(int)y+12,0,0);
    txt(F_S,ps?C_WHITE:C_GREY,0,x0+31,y+9,"%s",NAMES[c->id]);if(ps)txt(F_S,PTXT[i],2,x0+118,y+9,"P%d",i+1);else if(c->done)txt(F_S,C_GREEN,2,x0+118,y+9,"FIN");}
}
void hud_shared(float dt){
  rdpq_set_scissor(0,0,320,240);if(split==3)order_board(dt);ui_mode();rectc(0,119,320,2,RGB(0x0a1230));if(split<3)return;rectc(159,0,2,240,RGB(0x0a1230));if(sv.radar)shared_map(160,120,42);
}
void hud(Car*me,int vx,int vy,int vw,int vh){
  Run*r=&me->run;
#ifdef DEV_NOTE
  strcpy(r->notice,DEV_NOTE);r->noticeLeft=1;
#endif
 int sp=vh<200;rdpq_set_scissor(vx,vy,vx+vw,vy+vh);ui_mode();if(r->flash>0)rectc(vx,vy,vw,vh,RGBA32(250,87,89,(int)(r->flash*600)));
  if(me->done){finish_card(me,vx,vy,vw,vh);return;}
  if(vw<200){hud_quarter(me,vx,vy);return;}
  float L=vx+14,R=vx+vw-14,Tp=vy+(sp?(vy?4:9):12);
  int rk=race_rank(me);if(count_>0){me->rank=rk;me->rankT=-9;}else if(rk!=me->rank){me->ex=rk<me->rank;me->rank=rk;me->rankT=clock_;} // a place won or lost flashes behind the number
  float ra=clock_-me->rankT;if(ra<.5f&&!sp)glow2d(L+24,Tp+10,44*(1-ra),26*(1-ra*.6f),me->ex?RGBA32(255,214,80,(int)(230*(1-ra*2))):RGBA32(255,80,80,(int)(200*(1-ra*2))));
  if(!sp){
    panel(L-2,Tp-2,104,24,RGBA32(12,24,54,205),RGBA32(70,104,160,255));panel(R-74,Tp-2,76,24,RGBA32(12,24,54,205),r->total==coin_limit()?RGB(0xffc94d):RGBA32(70,104,160,255));
    if(mode==M_TT)txt(F_L,C_GOLD,0,L+3,Tp+18,"LAP %d/3",clampi(me->lap+1,1,3));else{txt(F_L,rk==1?C_GOLD:C_WHITE,0,L+3,Tp+18-(ra<.3f?(int)(9*fm_sinf(ra/.3f*PI_)):0),"%s",ORD[rk]);txt(F_M,C_CYAN,0,L+54,Tp+15,"LAP %d/3",clampi(me->lap+1,1,3));}
    float pu=clampf(1-(clock_-r->lastCoinAt)/.37f,0,1);ico(icoCoin,0,R-63,Tp+9,18+5*pu);txt(F_M,C_GOLD,2,R-4,Tp+13,"%d/%d",r->total,coin_limit());ui_mode();for(int i=0;i<5;i++)rectc(R-50+i*10,Tp+16,8,3,i<r->total%5||(r->total%5==0&&pu>.4f)?RGB(0xffc94d):RGB(0x3d5479));
    // item slot
    float ix=vx+vw/2+4;if(me->hold)panel(ix-17,Tp-2,34,33,RGBA32(12,24,54,205),me->hold?RGB(me->rollT>0?0xffffff:HUES[me->item>=0?me->item:24]):RGBA32(70,104,160,255));
    if(me->hold){icon_item(me->rollT>0?(int)(gt*15)*7%25:me->item,ix,Tp+14,27,gt);if(me->charges>1&&me->rollT<=0)txt(F_S,C_WHITE,2,ix+16,Tp+29,"x%d",me->charges);}
    char b[16];fmt_time(b,clock_);txt(F_S,C_WHITE,2,R,Tp+34,"%s",b);
    if(sv.radar)minimap(me,vx+50,vy+vh-46,78);
    if(story&&rival){float d=rival->s-me->s;txt(F_S,d>0?C_RED:C_CYAN,0,L,Tp+34,"%s %s",NAMES[rival->id],rival->done?"finished":d>0?"ahead":"behind");if(rival2){d=rival2->s-me->s;txt(F_S,d>0?C_RED:C_CYAN,0,L,Tp+46,"Harry %s",rival2->done?"finished":d>0?"ahead":"behind");}
      int m=earned|sv.books[campaign].stars[stage];for(int i=0;i<3;i++){if(m>>i&1)ico(icons[24],0,R-28+i*13,Tp+44,13);else{ui_mode();rectc(R-31+i*13,Tp+41,6,6,RGBA32(60,80,120,200));}}
      Gate*g=&gates[clampi(me->lap,0,2)];float gd=g->s-fmodp(me->s,T.L);if(gd>0&&gd<360&&!(earned&g->bit)&&count_<=0&&!sv.quiet)txt(F_M,C_GOLD,1,vx+vw/2,vy+74,"STAR  %s",g->x<0?"< LEFT":g->x>0?"RIGHT >":"CENTRE");}
  }else{
    txt(F_L,rk==1?C_GOLD:C_WHITE,0,L,Tp+19,"%s",ORD[rk]);txt(F_S,C_CYAN,0,L+50,Tp+12,"LAP %d/3",clampi(me->lap+1,1,3));txt(F_S,PTXT[me->player-1],0,L+50,Tp+24,"P%d %s",me->player,NAMES[me->id]);
    ico(icoCoin,0,R-48,Tp+7,14);txt(F_S,C_GOLD,2,R,Tp+11,"%d/%d",r->total,coin_limit());if(me->hold)panel(vx+vw/2-14,Tp-2,28,27,RGBA32(12,24,54,205),me->hold?RGB(me->rollT>0?0xffffff:HUES[me->item>=0?me->item:24]):RGBA32(70,104,160,255));if(me->hold){icon_item(me->rollT>0?(int)(gt*15)*7%25:me->item,vx+vw/2,Tp+11,23,gt);if(me->charges>1&&me->rollT<=0)txt(F_S,C_WHITE,2,vx+vw/2+13,Tp+24,"x2");}
    if(sv.radar)minimap(me,vx+vw-38,vy+vh-(vy?38:30),52);
  }
  if(me->magnet>0||me->guard>0||me->sun>0)txt(F_S,C_CYAN,sp?0:0,sp?L:vx+vw/2+26,sp?Tp+36:Tp+12,"%s %ds",me->magnet>0?"MAGNET":me->sun>0?"SUN":"GUARD",(int)ceilf(me->magnet>0?me->magnet:me->sun>0?me->sun:me->guard));
  if(mode==M_TT&&count_<=0&&!cars[1].done){float d=(me->s-cars[1].s)/maxf(60,me->v);txt(F_S,d>=0?C_GREEN:C_RED,0,L,Tp+34,"%s  %s%.1f",ttOwn?"Ghost":NAMES[cars[1].id],d>=0?"+":"-",minf(99,absf(d)));}int li=me->lap-1;if(!sp&&!sv.quiet&&li>=0&&li<2&&clock_-r->laps[li]<2.6f){char b[16];float t=r->laps[li]-(li?r->laps[li-1]:0);fmt_time(b,t);txt(F_M,C_CYAN,1,vx+vw/2,vy+vh-58,"LAP %d   %s",li+1,b);}
  if(!sp&&me->lap==2&&clock_-r->laps[1]<2.3f&&!sv.quiet){float t=clock_-r->laps[1],in=easeback(t/.4f),out=ease((t-1.9f)/.4f);uiX=(int)(330*(1-in)-330*out);ui_mode();rectc(-10,66,340,28,RGBA32(120,20,30,190));rectc(-10,64,340,2,RGB(0xffc94d));rectc(-10,94,340,2,RGB(0xffc94d));for(int i=0;i<22;i++)rectc(-10+i*16,68+(i&1)*12,8,12,RGBA32(255,255,255,24));txt(F_L,C_GOLD,1,160,89,"FINAL LAP!");uiX=0;}
  if(count_>0||clock_<.8f)lights(vx+vw/2,vy+(sp?48:72),sp?.75f:1);
  else if(absf(me->yaw)>1.16f){txt(F_M,C_RED,1,vx+vw/2,vy+(sp?52:96),me->yaw>0?"<< TURN LEFT":"TURN RIGHT >>");if(absf(me->yaw)>1.5f)txt(F_S,C_WHITE,1,vx+vw/2,vy+(sp?64:110),"C-UP  BACK ON TRACK");}
  else if(sv.quiet){}
  else if(r->noticeLeft>0&&sp)txt(F_S,C_GOLD,2,R,Tp+23,"%s",r->notice); // split screen: one small line under the coins, clear of the road
  else if(r->noticeLeft>0&&!(me->lap==2&&clock_-r->laps[1]<2.3f)){int w=(int)strlen(r->notice);float pw=minf(vw-30,w*6.4f+22);panel(vx+vw/2-pw/2,vy+50,pw,17,RGBA32(10,20,48,215),RGB(0xffc94d));txt(F_S,C_GOLD,1,vx+vw/2,vy+62,"%s",r->notice);}
  if(me->drift>0){int rd=drift_tier(me->drift);static const uint32_t dc[4]={0x7cebff,0xffc94d,0xff7a45,0xe06bff};static const float dl[5]={0,.78f,1.55f,2.35f,2.4f};float fl=rd==3?1:(me->drift-dl[rd])/(dl[rd+1]-dl[rd]);float w=74,x=vx+vw/2-w/2,y=vy+vh-(sp?14:24);panel(x-2,y-2,w+4,9,RGBA32(10,20,48,215),RGB(dc[rd]));if(rd)rectc(x,y,w,5,RGB(dc[rd-1]));rectc(x,y,w*fl,5,RGB(dc[rd]));if(rd==3&&((int)(gt*16)&1))rectc(x,y,w,5,RGB(0xffffff));if(rd&&!sv.quiet&&!sp)txt(F_S,rd==1?C_GOLD:rd==2?C_RED:C_PINK,1,vx+vw/2,y-5,rd==1?"TURBO":rd==2?"SUPER TURBO":"ULTRA TURBO!");}
}
