#include "lk.h"
// Presentation around the racing: the fly-by before the lights, the victory lap after the flag, dust, smoke and tyre marks.
float introT,introLen,finT;int attract;Cine cine;
Puff puffs[NPUFF];static int pn;
// ---------- cameras
static float land_h(float s,float x){return pos_at(s,x).h;}
static float shotS[2];
void cine_begin(int full){ // full: two shots around the circuit, then the grid. Short: just the grid
  introLen=introT=attract?0:full?INTRO_FULL:INTRO_SHORT;memset(&cine,0,sizeof cine);
  shotS[0]=T.L*.18f;shotS[1]=T.L*.55f;for(int i=0;i<T.nShow;i++)if(T.shows[i].type==SH_TARGET||T.shows[i].type==SH_JET||T.shows[i].type==SH_WHEEL||T.shows[i].type==SH_FRAME){shotS[1]=T.shows[i].s-330;break;}
  if(T.nHoop)shotS[0]=T.hoops[0].s-420;
}
static void rail(float s,float x,float h,float look,float lx,float p,float fov){ // a camera on the track, looking at a point further on
  Pos e=pos_at(s,x),t=pos_at(s+look,lx);cine=(Cine){1,e.x,e.y,maxf(e.h,land_h(s+30,x))+h,atan2f(t.y-e.y,t.x-e.x),p-(t.h-e.h)/maxf(60,look)*.6f,fov,s};
}
static float cutA;
// Cameras lift smoothly over the red ramps instead of driving through them
float ramp_lift(float s,float x){float l=0;for(int i=0;i<T.nRamp;i++){float d=absf(gap(T.ramps[i].s,s)),w=absf(T.ramps[i].x-x);if(d<95&&w<62)l=maxf(l,15*ease((95-d)/60)*ease((62-w)/26));}return l;}
static void look(float s,float x,float h,Car*c,float up,float fov){h+=ramp_lift(s,x);Pos e=pos_at(s,x),t=pos_at(c->s,c->x);float ex=e.x,ey=e.y,ez=e.h+h,d=sqrtf((t.x-ex)*(t.x-ex)+(t.y-ey)*(t.y-ey));cine=(Cine){1,ex,ey,ez,atan2f(t.y-ey,t.x-ex),atan2f(ez-(t.h+up),maxf(20,d)),fov,(s+c->s)*.5f};}
static void demo_cam(float dt){ // the title screen's demo: a new angle every few seconds, on whoever is worth watching
  static float t,s0;static int k,f;static float side;if(count_>0||clock_<.05f){t=3.4f;k=0;f=0;side=1;cine.on=0;return;}t-=dt;
  if(t<=0){t=4.6f;k++;side=-side;int want=1+(k*3+1)%5;for(int i=0;i<NCARS;i++)if(race_rank(&cars[i])==want)f=i;s0=cars[f].s+cars[f].v*2.1f;cutA=1;}
  Car*c=&cars[f];float u=1-t/4.6f;cutA=maxf(u<.05f?1-u/.05f:0,u>.96f?(u-.96f)/.04f:0);
  switch(k%5){case 1:look(s0,side*56,17,c,8,.72f+.25f*absf(u-.5f));break;case 2:look(c->s+58-8*u,c->x*.6f+side*14,17,c,11,1);break;case 3:look(c->s-150+40*u,c->x*.3f-side*20,104-30*u,c,0,.95f);break;case 4:look(c->s-46,c->x+side*(26-30*u),13+6*u,c,13,1);break;default:cine.on=0;}
}
void cine_step(float dt){ // moves the shot on. cine.on=0 hands over to the chase camera
  if(attract||state==S_REPLAY){demo_cam(dt);return;}cine.on=0;cutA=0;if(introT<=0)return;introT=maxf(0,introT-dt);float t=introLen-introT;if(introLen<INTRO_FULL)return;
  if(t<2.5f){float u=t/2.5f;rail(shotS[0]+u*250,-30+60*u,92-34*ease(u),190,0,.36f-.08f*u,1);cutA=t<.25f?1-t/.25f:t>2.35f?(t-2.35f)/.15f:0;}
  else if(t<5){float u=(t-2.5f)/2.5f;rail(shotS[1]+u*190,40-14*u,27+12*u,150,-10,.12f+.05f*u,.95f);cutA=t<2.65f?1-(t-2.5f)/.15f:t>4.85f?(t-4.85f)/.15f:0;}
  else cutA=t<5.15f?1-(t-5)/.15f:0;
}
// How far the chase camera has swung round the kart: 0 behind it (normal), 1 in front. ang is the angle in radians
float cine_orbit(Car*c,float*ang){
  *ang=0;if(introT>0){float u=clampf(introT/INTRO_SHORT,0,1);u=ease(u);*ang=u*2.75f;return u;}
  if(c->done){float u=ease(c->doneT/1.9f);*ang=(c->x>0?1:-1)*(2.55f*u+.16f*maxf(0,c->doneT-1.2f));return u;}return 0;
}
void cut_draw(void);
void cut_draw(void){if(cutA>0){ui_mode();rectc(0,0,320,240,RGBA32(5,8,20,(int)(255*clampf(cutA,0,1))));}}
void letterbox(float k){if(k<=0)return;int h=(int)(21*k);ui_mode();rectc(0,0,320,h,RGB(0x050814));rectc(0,240-h,320,h,RGB(0x050814));}
extern int gp_on(void);extern void gp_label(char*o);
void cine_card(void){ // the title card over the fly-by
  float t=introLen-introT,out=ease((introT-.0f)/.35f);rdpq_set_scissor(0,0,320,240);
  if(cutA>0){ui_mode();rectc(0,0,320,240,RGBA32(5,8,20,(int)(255*clampf(cutA,0,1))));}
  letterbox(minf(out,ease(t/.4f)));int full=introLen>=INTRO_FULL;
  float in=easeout((t-.15f)/.55f),k=full&&t>4.7f?1-ease((t-4.7f)/.3f):full?1:minf(1,introT/.3f);if(in<=0||k<=0)return;
  uiX=(int)(-330*(1-in)-330*(1-k));ui_mode();uint32_t col=COURSE_COL[course];
  for(int i=0;i<4;i++){rectc(0,150+i*12,236-i*9,12,RGBA32(10,18,46,205));}rectc(0,146,240,3,RGB(col));rectc(0,150,5,48,RGB(col));
  txt(F_L,C_WHITE,0,16,175,"%s",COURSE[course][0]);txt(F_M,C_GOLD,0,16,192,"%s",COURSE[course][1]);
  char b[48];if(gp_on())gp_label(b);else if(story)sprintf(b,"Beat %s",campaign==2&&stage==14?"Lu and Harry":NAMES[CH[campaign][stage].rival]);else sprintf(b,"3 laps  /  %s",COURSE[course][4]);
  float in2=easeout((t-.35f)/.55f);uiX=(int)(-330*(1-in2)-330*(1-k));ui_mode();rectc(0,200,14+strlen(b)*6.2f+14,15,RGBA32(10,18,46,225));txt(F_S,C_CYAN,0,16,211,"%s",b);
  uiX=0;if(full&&t>1)txt(F_S,C_GREY,2,308,234,"A Skip");
}
void arena_card(void){ // names the arena while the lights count down
  if(count_<1.25f)return;float in=easeout((3.4f-count_)/.4f),k=ease((count_-1.25f)/.3f);rdpq_set_scissor(0,0,320,240);uiX=(int)(-330*(1-in)-330*(1-k));int y=split>1?96:158;ui_mode();for(int i=0;i<4;i++)rectc(0,y+4+i*12,236-i*9,12,RGBA32(10,18,46,205));rectc(0,y,240,3,RGB(0xffc94d));rectc(0,y+4,5,48,RGB(0xffc94d));
  txt(F_L,C_WHITE,0,16,y+29,"%s",ARENA[arena_][0]);txt(F_M,C_GOLD,0,16,y+46,"%s",ARENA[arena_][1]);uiX=0;}
static const char*const PL[9]={"","1ST","2ND","3RD","4TH","5TH","6TH","7TH","8TH"};
void finish_card(Car*me,int vx,int vy,int vw,int vh){ // over the victory lap
  int rk=race_rank(me);float t=me->doneT,m=vx+vw/2;char b[16];
  if(vw==320&&vh==240){
    if(rk<=3&&t>.2f){static const uint32_t c[5]={0xffc94d,0x7cebff,0xff6a5e,0xffffff,0x74f5a6};ui_mode();for(int j=0;j<44;j++){float y=fmodp(j*53+t*(58+j%7*11),250)-6,x=fmodp(j*97+9*fm_sinf(t*2+j),320);rectc(x,y,3,1+absf(fm_sinf(t*5+j))*3,RGB(c[j%5]));}}
    letterbox(ease(t/.5f)*(finT>FIN_LEN-.4f?ease((FIN_LEN-finT)/.4f):1));
    float in=easeback(t/.45f),out=t>1.5f?ease((t-1.5f)/.35f):0;if(out<1){uiX=(int)(340*(1-in)-340*out);ui_mode();rectc(-20,94,380,34,RGBA32(12,22,56,215));rectc(-20,91,380,3,RGB(0xffc94d));rectc(-20,128,380,3,RGB(0xffc94d));for(int i=0;i<24;i++)rectc(-16+i*16,96+(i&1)*15,8,15,RGBA32(255,255,255,20));txt(F_L,C_GOLD,1,160,121,"FINISH!");uiX=0;}
    if(t>1.8f){float i2=easeback((t-1.8f)/.4f);uiY=(int)(70*(1-i2));glow2d(74,192,60,40,rk==1?RGBA32(255,190,60,170):RGBA32(90,160,255,120));if(mode==M_TT)txt(F_L,C_GOLD,1,74,202,"TIME");else txt(F_L,rk==1?C_GOLD:C_WHITE,1,74,202,"%s",PL[rk]);fmt_time(b,me->finishTime);txt(F_M,C_CYAN,1,74,217,"%s",b);uiY=0;
      if(mode!=M_TT)for(int i=1;i<NCARS;i++)if(cars[i].done&&absf(cars[i].finishTime-me->finishTime)<.16f){if(fmodp(t,.4f)<.3f)txt(F_M,C_RED,2,306,217,"PHOTO FINISH!");break;}}
    return;}
  float in=easeback(t/.4f);int q=vw<200;uiY=(int)(-60*(1-in));ui_mode();rectc(m-(q?52:72),vy+vh/2-(q?22:26),q?104:144,q?46:52,RGBA32(12,22,56,190));rectc(m-(q?52:72),vy+vh/2-(q?24:28),q?104:144,2,RGB(PCOL[me->player-1]));txt(F_L,rk==1?C_GOLD:C_WHITE,1,m,vy+vh/2+2,"%s",PL[rk]);fmt_time(b,me->finishTime);txt(F_M,C_CYAN,1,m,vy+vh/2+18,"%s",b);uiY=0;
}
// ---------- dust, smoke and spray: small soft puffs that live in the world
void fx_puff(float x,float h,float y,float vx,float vh,float vy,float life,float size,float grow,uint32_t col,int a){Puff*p=&puffs[pn];pn=(pn+1)%NPUFF;*p=(Puff){x,y,h,vx,vy,vh,0,life,size,grow,col,1,a};}
static uint32_t dust(void){static const uint32_t d[17]={0xD9C79A,0xB59B74,0x9FB07C,0xCFE9F5,0xB39A78,0xE6D3A0,0xBFD4E0,0xE0CDA0,0xA8BC80,0x8792B4,0xB8A48C,0xC9B48E,0xCFE6EE,0x9DBB74,0x9CC088,0xA9C07A,0xB8A8FF};return d[T.id];}
#define NSK 96
static T3DVertPacked*skv;static uint8_t skon[NSK];static float skx[NSK],sky_[NSK];static int skn;
static struct{float x[2][2],y[2][2],h[2][2];int on;float s;}skl[NCARS];
void fx_reset(void){memset(puffs,0,sizeof puffs);memset(skon,0,sizeof skon);memset(skl,0,sizeof skl);skn=0;}
void fx_event(Car*c,int kind){ // 1 hit, 2 landing, 3 boost
  if(split>2&&!c->player)return;Pos p=pos_at(c->s,c->x);float dx=fm_cosf(p.a),dy=fm_sinf(p.a),v=c->v*.55f;
  if(kind==1)for(int i=0;i<7;i++){float a=i*TAU/7;fx_puff(p.x,p.h+5,p.y,dx*v+fm_cosf(a)*34,16,dy*v+fm_sinf(a)*34,.55f,3,15,i&1?0xFFFFFF:0xD8DCEB,150);}
  if(kind==2){int off=absf(c->x)>61;for(int i=0;i<(c->player?8:4);i++){float a=i*TAU/8;fx_puff(p.x,p.h+1.5f,p.y,dx*c->v*.8f+fm_cosf(a)*30,7,dy*c->v*.8f+fm_sinf(a)*30,.42f,2.4f,14,off?dust():0xE4E8F4,120);}}
  if(kind==3)for(int i=0;i<5;i++){float j=frand(20)-10;fx_puff(p.x-dx*9-dy*j*.4f,p.h+2,p.y-dy*9+dx*j*.4f,dx*c->v*.45f-dy*j,8+frand(8),dy*c->v*.45f+dx*j,.5f,2.6f,13,i&1?0xBDF6FF:0xFFFFFF,150);}
}
extern float rain_now(void);
void fx_step(float dt){
  for(int i=0;i<NPUFF;i++)if(puffs[i].on){Puff*p=&puffs[i];p->age+=dt;if(p->age>=p->life){p->on=0;continue;}p->x+=p->vx*dt;p->y+=p->vy*dt;p->h+=p->vh*dt;float k=1-minf(1,dt*2.4f);p->vx*=k;p->vy*=k;p->vh*=k;}
  int H=humans();float wet=rain_now();
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(split>2&&!c->player)continue;int nr=c->player;for(int p=0;p<H&&!nr;p++)nr=absf(gap(c->s,cars[p].s))<190;if(!nr){skl[i].on=0;continue;}
    int off=absf(c->x)>61,gnd=c->air<=0&&c->hop<=0,slide=gnd&&(c->slide||c->spin>0||(c->player&&c->skidding));Pos p=pos_at(c->s,c->x);float ang=p.a+(c->player?chassis(c):c->yaw),dx=fm_cosf(ang),dy=fm_sinf(ang),vx=fm_cosf(p.a)*c->v,vy=fm_sinf(p.a)*c->v;
    c->puffT-=dt;if(c->puffT<=0&&gnd&&c->v>40&&(slide||off||wet>.35f)){c->puffT=(c->player?.045f:.10f)*(split?1.8f:1);int sd=(i+(int)(clock_*30))&1?1:-1;float bx=p.x-dx*8-dy*sd*5,by=p.y-dy*8+dx*sd*5;
      if(off)fx_puff(bx,p.h+1.5f,by,vx*.42f+frand(16)-8,10+frand(10),vy*.42f+frand(16)-8,.5f,2.2f,14,dust(),165);
      else if(slide)fx_puff(bx,p.h+1.2f,by,vx*.40f-dy*c->slide*20,6+frand(6),vy*.40f+dx*c->slide*20,.44f,1.8f,11,0xF0F2FA,105);
      else fx_puff(bx,p.h+1,by,vx*.6f,13+frand(9),vy*.6f,.28f,1.3f,7,0xDDEBFA,90);}
    // tyre marks
    if(!skv){skv=malloc_uncached_aligned(16,NSK*4*32);if(!skv)return;memset(skv,0,NSK*4*32);}
    if(!(slide&&!off&&c->v>45)||T.id==14){skl[i].on=0;continue;}
    float nx[2][2],ny[2][2],nh[2][2];for(int w=0;w<2;w++)for(int e=0;e<2;e++){float o=(w?5.4f:-5.4f)+(e?1.15f:-1.15f);nx[w][e]=p.x-dx*4.5f-dy*o;ny[w][e]=p.y-dy*4.5f+dx*o;nh[w][e]=p.h+.55f;}
    if(!skl[i].on){memcpy(skl[i].x,nx,16);memcpy(skl[i].y,ny,16);memcpy(skl[i].h,nh,16);skl[i].on=1;skl[i].s=c->s;continue;}
    if(c->s-skl[i].s<6)continue;T3DVertPacked*v=skv+skn*4;
    for(int w=0;w<2;w++){float X[4]={skl[i].x[w][0],skl[i].x[w][1],nx[w][0],nx[w][1]},Y[4]={skl[i].y[w][0],skl[i].y[w][1],ny[w][0],ny[w][1]},H_[4]={skl[i].h[w][0],skl[i].h[w][1],nh[w][0],nh[w][1]};
      for(int k=0;k<4;k++){int16_t*q=t3d_vertbuffer_get_pos(v,w*4+k);q[0]=(int)(X[k]*RS);q[1]=(int)(H_[k]*RS);q[2]=(int)(Y[k]*RS);*t3d_vertbuffer_get_color(v,w*4+k)=0xFFFFFFFF;}}
    skx[skn]=p.x;sky_[skn]=p.y;skon[skn]=1;skn=(skn+1)%NSK;memcpy(skl[i].x,nx,16);memcpy(skl[i].y,ny,16);memcpy(skl[i].h,nh,16);skl[i].s=c->s;}
}
extern int in_view(float x,float y,float far,float r);
void skid_draw(void){ // called while the ground's matrix is set. Oldest marks are the faintest
  if(!skv)return;int any=0;for(int k=0;k<NSK;k+=8){int i0=(skn+k)%NSK&~7,vis=0;for(int j=0;j<8&&!vis;j++)vis=skon[i0+j]&&in_view(skx[i0+j],sky_[i0+j],330,12);if(!vis)continue;
    if(!any){any=1;rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER_FLAT);rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_zbuf(true,false);t3d_fog_set_enabled(false);t3d_state_set_drawflags(T3D_FLAG_DEPTH);}
    rdpq_set_prim_color(RGBA32(14,12,20,50+k*78/NSK));t3d_vert_load(skv+i0*4,0,64);for(int j=0;j<8;j++)if(skon[i0+j])for(int w=0;w<2;w++){int b=j*8+w*4;t3d_tri_draw(b,b+1,b+2);t3d_tri_draw(b+1,b+3,b+2);}t3d_tri_sync();gfx_tris+=32;}
}
