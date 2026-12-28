#include "lk.h"
// Battle mode. Three balloons each, one item at a time, one hit pops one balloon, last driver with a balloon wins.
BK bk[NBK];BShot bshot[NBSHOT];BPuff bpuff[NBPUFF];float boxT[16],battleClock;int nbk,battleCpu=1,arena_,battleOver,battleWinner;static float overT,lastBump;static int wins[NBK];
const char*const BNAME[BI_N]={"Basketball","Yellow footy","Bar of soap","Chocolate bar","Soft drink","Basketball shoe","Balaclava"};
const char*const ARENA[NARENA][3]={{"Henley Square","Beach","Fly off the jetty and jump the steps to the sand"},{"City Skate","Skate park","Carve the big bowl and launch off the pyramid"},{"Bonython Park","Grass","Four hills, a pond and a bridge to sneak under"},{"Ice Arena","Slippery ice","Slide about the rink or grip up on the snow hill"}};
#define TOPB 172.0f
#define BOOSTB 238.0f
#define GRAV (ck(CK_MOON)?95.0f:230.0f)
#define FASTB (ck(CK_TURBO)?1.3f:1)
#define KR 7.0f
static inline float follow(float a,float b,float r,float dt){return a+(b-a)*(1-fm_expf(-r*dt));}
void battle_reset_wins(void){memset(wins,0,sizeof wins);}
static void say(BK*c,const char*f,...){if(c->cpu)return;va_list v;va_start(v,f);vsnprintf(c->notice,40,f,v);va_end(v);c->noticeLeft=1.9f;}
static void puff(float x,float y,float z,uint32_t col,int n,float sp,float up,float size){for(int i=0;i<NBPUFF&&n>0;i++)if(!bpuff[i].on){float a=frand(TAU),v=frand(sp)+sp*.25f;bpuff[i]=(BPuff){1,-1,x,y,z+4,fm_cosf(a)*v,fm_sinf(a)*v,frand(up)+up*.3f,0,.45f+frand(.35f),size*(.7f+frand(.6f)),n%4?col:0xFFFBEA};n--;}}
// how loud something at x,y is: full next to a human driver, silent far away
static float near_(float x,float y){float b=0;for(int i=0;i<nbk;i++)if(!bk[i].cpu){float dx=bk[i].x-x,dy=bk[i].y-y,d=sqrtf(dx*dx+dy*dy);b=maxf(b,clampf(1.15f-d/420,0,1));}return b;}
static void bsnd(int id,float vol,float rate,float x,float y){float n=near_(x,y);if(n>.06f)snd(id,vol*n,rate);}
static uint8_t hard[16]; // crates the computer leaves alone: up on a block, or shut in on every side
static void hard_find(void){for(int i=0;i<A.nBox;i++){float*b=A.box[i];int shut=0;for(int k=0;k<12;k++){float dx=fm_cosf(k*TAU/12)*8,dy=fm_sinf(k*TAU/12)*8,x=b[0],y=b[1],z=b[2],nx,ny;for(int j=0;j<13;j++){x+=dx;y+=dy;float px=x,py=y;z=arena_support(x,y,z,NULL,NULL);if(arena_push(&px,&py,z,4,&nx,&ny)){shut++;break;}}}hard[i]=shut>=11||b[2]>arena_ground(b[0],b[1])+BSTEP;}}
static int alive(void){int n=0;for(int i=0;i<nbk;i++)n+=!bk[i].out;return n;}
void battle_begin(void){
  extern void faces_free(void);rspq_wait();faces_free();pics_free();snd_loops_off();track_free();arena_free();battle_art(1);
  arena_load(arena_);hard_find();
#ifdef DEV
  for(int i=0;i<A.nBox;i++)if(hard[i])debugf("hard crate %d at %.0f %.0f\n",i,A.box[i][0],A.box[i][1]);
#endif
  memset(bk,0,sizeof bk);memset(bshot,0,sizeof bshot);memset(bpuff,0,sizeof bpuff);memset(boxT,0,sizeof boxT);memset(cars,0,sizeof cars);cheated=0;story=0;
  battleClock=0;count_=3.4f;battleOver=0;battleWinner=-1;overT=0;lastBump=-9;clock_=0;int H=humans();nbk=battleCpu||H<2?NBK:H;
  int pool[18],np=0;for(int i=0;i<roster_size();i++){int t=0;for(int p=0;p<H;p++)t|=i==picks[p];if(!t)pool[np++]=i;}
  int sp[4]={0,1,2,3};for(int i=3;i>0;i--){int j=irand(i+1),t=sp[i];sp[i]=sp[j];sp[j]=t;}if(nbk==2){sp[0]=0;sp[1]=2;if(irand(2)){sp[0]=2;sp[1]=0;}}
  for(int i=0;i<nbk;i++){BK*c=&bk[i];c->seat=i;c->cpu=i>=H;if(c->cpu){int k=irand(np);c->id=pool[k];pool[k]=pool[--np];}else c->id=picks[i];c->balloons=3;c->item=-1;c->tgt=-1;c->wins=wins[i];float*q=A.spawn[sp[i]];c->x=q[0];c->y=q[1];c->z=arena_support(c->x,c->y,90,NULL,NULL);c->z=arena_support(c->x,c->y,arena_ground(c->x,c->y),NULL,NULL);c->heading=c->velocity=c->cam=q[2];
    c->set=set_for(c->id,variant_of(c->id));kart_pals_load(i,c->set,c->cpu?0:sv.paint[c->id]);kart_preload(c->set,0);}
}
static void roll(BK*c){static const uint8_t w[BI_N]={26,17,22,12,6,9,8};int t=irand(100),i=0;while(i<BI_N-1&&t>=w[i])t-=w[i++];c->item=i;
#ifdef DEV_ITEM
  c->item=DEV_ITEM;
#endif
  c->hold=1;c->delay=c->cpu?.7f+frand(1.4f):.2f;c->tx=0;}
static int knock(BK*c,BK*by,int type){ // one hit, one balloon
  if(c->out||c->immune>0||c->can>0||c->hide>0||battleOver)return 0;
  c->balloons--;c->spin=c->spinT=type==BI_SOAP?1.25f:1.05f;c->immune=c->spin+2.6f;c->boost=0;c->v*=.35f;c->slide=c->drift=0;c->vz=62;c->air=1;c->z+=.7f;c->flash=.25f;static const uint32_t LC[4]={0xffc21e,0x1accfa,0x40db6b,0xff6bc2};
  puff(c->x,c->y,c->z+12,LC[c->seat],12,46,60,2.4f);bsnd(140,.85f,.95f+frand(.12f),c->x,c->y);if(type==BI_SOAP)bsnd(143,.5f,1,c->x,c->y);else if(type==BI_BALL)bsnd(137,.6f,.85f,c->x,c->y);
  if(by&&by!=c){by->pops++;say(by,"Popped %s!",NAMES[c->id]);}
  if(!c->balloons){c->place=alive();c->out=1;c->outT=battleClock;c->hold=0;c->stunk=by&&by!=c?by->seat+1:0;puff(c->x,c->y,c->z+4,0xE8EEF8,18,60,70,3.4f);bsnd(155,.7f,1,c->x,c->y);say(c,"Out!");}
  else{say(c,c->balloons==1?"Last balloon!":by&&by!=c?"%s got you!":"Oops!",by?NAMES[by->id]:"");if(c->balloons==1&&!c->cpu)snd(151,.5f,1);}
  return 1;
}
static BShot*shot(BK*c,int type,float a,float sp,float off){int k=-1,n=0;float old=-1;for(int i=0;i<NBSHOT;i++){if(!bshot[i].on){if(k<0)k=i;}else if(bshot[i].type==BI_SOAP)n++;}
  if(k<0||(type==BI_SOAP&&n>=14)){k=0;for(int i=0;i<NBSHOT;i++)if(bshot[i].on&&bshot[i].type==BI_SOAP&&bshot[i].age>old){old=bshot[i].age;k=i;}}
  BShot*s=&bshot[k];*s=(BShot){1,type,c->seat,0,0,c->x+fm_cosf(a)*off,c->y+fm_sinf(a)*off,c->z+2,fm_cosf(a)*sp,fm_sinf(a)*sp,0,0,type==BI_BALL?8.5f:type==BI_FOOTY?6:60,0};float nx,ny;arena_push(&s->x,&s->y,s->z,4,&nx,&ny);return s;}
static int nearest(BK*c,float cone){int b=-1;float bd=1e9;for(int i=0;i<nbk;i++){BK*o=&bk[i];if(o==c||o->out||o->hide>0)continue;float dx=o->x-c->x,dy=o->y-c->y,d=dx*dx+dy*dy;if(cone<4&&absf(wrapa(atan2f(dy,dx)-c->heading))>cone)continue;if(d<bd){bd=d;b=i;}}return b;}
static void use(BK*c,int up,int down){
  if(!c->hold||c->delay>0||c->spin>0||c->out)return;int it=c->item;c->hold=0;c->item=-1;c->delay=.35f;float a=c->heading;say(c,"%s",BNAME[it]);
  switch(it){
  case BI_BALL:if(down)a+=PI_;shot(c,it,a,300,15);bsnd(136,.75f,1,c->x,c->y);break;
  case BI_FOOTY:{BShot*s=shot(c,it,a,238,15);int t=nearest(c,1.0f);if(t<0)t=nearest(c,9);s->near=t;bsnd(138,.8f,1,c->x,c->y);if(t>=0&&!bk[t].cpu){snd(139,.45f,1);say(&bk[t],"Footy incoming!");}break;}
  case BI_SOAP:if(up){BShot*s=shot(c,it,a,maxf(60,c->v)+120,14);s->vz=88;}else shot(c,it,a+PI_,0,17);bsnd(142,.7f,1,c->x,c->y);break;
  case BI_CHOC:c->boost=1.4f;bsnd(144,.7f,1,c->x,c->y);break;
  case BI_CAN:c->can=7;c->immune=0;bsnd(145,.75f,1,c->x,c->y);break;
  case BI_SHOE:c->vz=ck(CK_MOON)?120:174;c->air=1;c->z+=.8f;c->hop=0;puff(c->x,c->y,c->z,0xFFFFFF,10,40,20,3);bsnd(147,.75f,1,c->x,c->y);break;
  case BI_MASK:{c->hide=6.5f;puff(c->x,c->y,c->z+6,0x8A94C0,14,40,40,3.2f);bsnd(149,.7f,1,c->x,c->y);int r=irand(nbk);for(int k=0;k<nbk;k++){BK*o=&bk[(r+k)%nbk];if(o==c||o->out||!o->hold||o->hide>0)continue;c->hold=1;c->item=o->item;c->delay=.6f;o->hold=0;o->item=-1;snd(150,.6f,1);say(c,"Stole %s's item!",NAMES[o->id]);say(o,"%s nicked your item!",NAMES[c->id]);break;}break;}
  }
}
static void move(BK*c,float dt,Pad*in){
  int brake=in->brake,gas=in->gas>.05f,sf=c->air?0:arena_surf(c->x,c->y),ice=sf==3;float steer=absf(in->x)<.028f?0:in->x;
  // --- speed
  float top=TOPB*FASTB*(c->can>0?1.22f:sf==1?.9f:sf==2?.66f:1);if(c->boost>0)top=BOOSTB*FASTB;float t=gas&&!brake?top:0;if(brake&&c->v<8)t=-54;if(c->spin>0)t=20;
  float acc=(c->boost>0?360:190-95*minf(1,absf(c->v)/TOPB))*(ice?.66f:1),dec=brake?(ice?130:340):c->spin>0?220:!gas?(ice?38:95):130;if(c->air){acc*=.3f;dec*=.25f;}if(c->v<0&&t>c->v)acc=maxf(acc,260);
  c->v+=clampf(t-c->v,-dt*dec*FASTB,dt*acc*FASTB);
  // --- steering: the same handling as the races, with less grip on ice
  if(in->drift&&!c->shifted&&!c->air&&c->spin<=0){c->vz=ck(CK_MOON)?52:46;c->air=1;c->z+=.7f;c->hop=1;bsnd(60,.35f,1.6f+frand(.24f),c->x,c->y);}c->shifted=in->drift;
  if(c->spin>0)c->wheel=c->slide=c->drift=0;
  if(!c->slide&&in->drift&&absf(steer)>.09f&&c->v>58&&c->spin<=0&&(!c->air||c->hop))c->slide=signf(steer);
  if(c->slide&&(!in->drift||brake||c->v<46)){if(c->drift>.78f&&!brake){c->boost=maxf(c->boost,.78f);bsnd(45,.5f,1.1f,c->x,c->y);}c->slide=c->drift=0;}
  if(c->slide&&!c->air){float o=c->drift;c->drift=minf(1,c->drift+dt*1.38f);if(o<=.78f&&c->drift>.78f)bsnd(102,.35f,1.28f,c->x,c->y);}
  float prev=c->wheel;c->wheel=c->spin>0?0:steer;if(prev*steer<=0)c->steerTime=0;c->steerTime=steer?minf(.25f,c->steerTime+dt):0;
  float rate=(c->slide?2.15f:1.72f)*(.63f+.37f*c->steerTime/.25f),mt=clampf(c->v/40,-1,1);if(gas&&!brake&&absf(mt)<.45f&&c->spin<=0)mt=.45f; /* a pinned kart can still turn away */
  c->heading=wrapa(c->heading+steer*rate*mt*(c->air?.6f:1)*dt);float slip=wrapa(c->heading-c->velocity),grip=ice?(c->slide?1.5f:2.7f):c->slide?5.4f:c->air?6:23;if(c->v<0)slip=0,c->velocity=c->heading;c->velocity=wrapa(c->heading-slip*fm_expf(-dt*grip));
  c->skid=!c->air&&absf(c->v)>45&&(c->slide||brake||(ice&&absf(slip)>.22f));
  // --- hills push back, ramps throw you in the air
  float gx,gy,dx=fm_cosf(c->velocity),dy=fm_sinf(c->velocity),h=arena_support(c->x,c->y,c->z,&gx,&gy),sl=gx*dx+gy*dy;
  if(!c->air){c->v-=dt*125*clampf(sl,-1.3f,1.7f);float gm=sqrtf(gx*gx+gy*gy);if(gm>.3f){c->kx-=gx*dt*78;c->ky-=gy*dt*78;}}
  float ox=c->x,oy=c->y;c->x+=(dx*c->v+c->kx)*dt;c->y+=(dy*c->v+c->ky)*dt;c->kx*=fm_expf(-3.8f*dt);c->ky*=fm_expf(-3.8f*dt);float nx,ny;
  if(arena_push(&c->x,&c->y,c->z,KR,&nx,&ny)){float into=-(dx*nx+dy*ny)*c->v-(c->kx*nx+c->ky*ny);if(into>0){float k=clampf(into/maxf(40,absf(c->v)),0,1);if(into>45){float b=minf(120,into*.62f);c->kx+=nx*b;c->ky+=ny*b;c->v*=1-.72f*k;if(battleClock>c->bump){c->bump=battleClock+.35f;bsnd(48,.45f*minf(1,into/130),.9f+frand(.2f),c->x,c->y);}}else{c->v*=1-.35f*k*minf(1,dt*12);float q=c->kx*nx+c->ky*ny;if(q<0){c->kx-=nx*q;c->ky-=ny*q;}}}}
  c->px+=absf(c->v)*dt;
  // --- height
  float g=arena_support(c->x,c->y,c->z,NULL,NULL);
  if(!c->air){float vz=clampf(sl*c->v,-160,140),fz=c->z+vz*dt-.5f*GRAV*dt*dt;
    if(fz>g+.45f){c->air=1;c->hop=0;c->vz=vz>10?minf(142,vz*1.42f+24):vz;c->z=maxf(fz,g+.46f);if(vz>10&&!c->cpu&&c->v>90)snd(129,.35f,1.2f);}else c->z=g;}
  else{c->vz-=GRAV*dt;c->z+=c->vz*dt;if(c->z<=g&&c->vz<=0){float fall=-c->vz;c->z=g;c->air=0;c->hop=0;c->vz=0;if(fall>60){c->settle=.29f;bsnd(148,clampf(fall/210,.2f,.8f),1,c->x,c->y);if(arena_surf(c->x,c->y)==1)puff(c->x,c->y,g,0xE8D2A0,7,34,26,3);}}else if(c->z<g)c->z=g;}
  (void)ox;(void)oy;(void)h;int ns=arena_surf(c->x,c->y);if(ns==2&&!c->air&&c->splash<=0&&absf(c->v)>40){bsnd(153,.6f,.95f+frand(.1f),c->x,c->y);puff(c->x,c->y,c->z,0xDFF8FF,12,44,64,2.6f);}if(ns==2&&!c->air)c->splash=.7f;
  if(c->spin<=0)c->cam=wrapa(c->cam+wrapa((c->v<0?c->heading:c->velocity)-c->cam)*(1-fm_expf(-(ice?9:15)*dt)));
}
// ---- computer drivers
static float probe(BK*c,float a,float far){float x=c->x,y=c->y,z=c->z,dx=fm_cosf(a)*13,dy=fm_sinf(a)*13,nx,ny;for(float d=13;d<=far;d+=13){x+=dx;y+=dy;float px=x,py=y;z=arena_support(x,y,z,NULL,NULL);if(arena_push(&px,&py,z,KR,&nx,&ny))return d-13;for(int i=0;i<NBSHOT;i++)if(bshot[i].on&&bshot[i].type==BI_SOAP&&absf(bshot[i].x-x)<12&&absf(bshot[i].y-y)<12&&absf(bshot[i].z-z)<14)return d-13;}return far;}
static float since[NBK];static void cpu(BK*c,float dt,Pad*o){
  memset(o,0,sizeof*o);o->gas=1;if(c->spin>0)return;static const float er[3]={.17f,.09f,.04f};float skill=er[sv.pace%3];
  c->stuckT+=dt;if(c->stuckT>.8f){float dx=c->x-c->tx,dy=c->y-c->ty;if(c->tx&&dx*dx+dy*dy<170&&c->backT<=0){c->backT=.75f;c->goalT=0;since[c->seat]+=2;}c->tx=c->x;c->ty=c->y;c->stuckT=0;}
  int r=nearest(c,9);float rd=1e9,ra=0;if(r>=0){BK*e=&bk[r];float dx=e->x-c->x,dy=e->y-c->y;rd=sqrtf(dx*dx+dy*dy);float ld=c->item==BI_BALL?rd/300*.8f:0;dx+=fm_cosf(e->velocity)*e->v*ld;dy+=fm_sinf(e->velocity)*e->v*ld;ra=wrapa(atan2f(dy,dx)-c->heading);}
  c->goalT-=dt;static float gxy[NBK][2];static int8_t last[NBK],avoid[NBK];float*G=gxy[c->seat];int me=c->seat;since[me]+=dt;if(since[me]>4.5f){avoid[me]=last[me];since[me]=0;c->goalT=0;} /* going round in circles: try another crate */
  if(c->goalT<=0){c->goalT=.35f+frand(.3f);int hunt=r>=0&&(c->can>0||(c->hold&&(c->item==BI_BALL||c->item==BI_FOOTY||c->item==BI_CAN||c->item==BI_CHOC)));
    if(r>=0&&bk[r].can>0&&c->can<=0&&rd<260){G[0]=c->x*2-bk[r].x;G[1]=c->y*2-bk[r].y;}
    else if(hunt){G[0]=bk[r].x;G[1]=bk[r].y;}
    else{int b=-1;float bd=1e9;for(int i=0;i<A.nBox;i++){if(boxT[i]>1.2f||i==avoid[me]||hard[i])continue;float dx=A.box[i][0]-c->x,dy=A.box[i][1]-c->y,d=sqrtf(dx*dx+dy*dy)+((i*7+c->seat*5)%4)*60;if(d<bd){bd=d;b=i;}}if(b>=0){G[0]=A.box[b][0];G[1]=A.box[b][1];if(b!=last[me]){last[me]=b;since[me]=0;}}else{G[0]=200+frand(620);G[1]=200+frand(620);c->goalT=1.5f;}}if(hunt)since[me]=0;}
  float want=atan2f(G[1]-c->y,G[0]-c->x);
  c->aimT-=dt;if(c->aimT<=0){c->aimT=.10f+frand(.05f);static const float of[7]={0,.42f,-.42f,.9f,-.9f,1.6f,-1.6f};float best=1e9,ba=want;for(int k=0;k<7;k++){float a=want+of[k],f=probe(c,a,k<3?117:91),cost=absf(of[k])*1.0f+(f<90?(90-f)*.036f:0)+absf(wrapa(a-c->heading))*.12f;if(cost<best){best=cost;ba=a;}}c->deflect_=ba;}
  float e=wrapa(c->deflect_-c->heading);o->x=clampf(e*2.3f,-1,1);{float gd=sqrtf((G[0]-c->x)*(G[0]-c->x)+(G[1]-c->y)*(G[1]-c->y)),ga=absf(wrapa(want-c->heading));if(ga>.5f&&gd<170){if(c->v>62)o->gas=0;if(ga>.8f&&gd<120&&c->v>74)o->brake=1;}}if(absf(e)>1.3f&&c->v>95)o->brake=1,o->gas=0;
  if(c->backT>0){c->backT-=dt;o->gas=0;o->brake=1;o->x=-signf(e);if(c->backT<=0&&c->hold&&c->item==BI_SHOE)o->item=1;}
  if(c->hold&&c->delay<=0){c->holdT+=dt;int go=0,down=0,up=0;switch(c->item){
    case BI_BALL:if(rd<330&&absf(ra)<.05f+skill)go=1;else if(rd<170&&absf(absf(ra)-PI_)<.10f+skill)go=down=1;else if((c->holdT>5&&absf(ra)<.45f)||c->holdT>9)go=1;break;case BI_FOOTY:go=rd<430&&absf(ra)<.6f;break;
    case BI_SOAP:go=(rd<130&&absf(ra)>2.3f)||c->holdT>4.5f;if(rd>70&&rd<150&&absf(ra)<.12f&&skill<.1f)go=up=1;break;case BI_CHOC:go=absf(e)<.12f&&(rd<260||c->holdT>2);break;case BI_CAN:go=rd<300||c->holdT>3;break;
    case BI_SHOE:for(int i=0;i<NBSHOT;i++)if(bshot[i].on&&bshot[i].type!=BI_SOAP&&bshot[i].owner!=c->seat&&absf(bshot[i].x-c->x)<75&&absf(bshot[i].y-c->y)<75)go=1;if(c->holdT>7)go=1;break;
    case BI_MASK:{int any=0;for(int i=0;i<nbk;i++)any|=i!=c->seat&&bk[i].hold&&!bk[i].out;go=(any&&c->holdT>1.2f)||c->holdT>6;break;}}
    if(go){o->item=1;o->y=up?1:down?-1:0;c->holdT=0;}}else c->holdT=0;
}
static void shots_step(float dt){
  for(int i=0;i<NBSHOT;i++){BShot*s=&bshot[i];if(!s->on)continue;s->age+=dt;s->life-=dt;if(s->life<=0){s->on=0;puff(s->x,s->y,s->z,0xFFFFFF,5,20,20,2);continue;}float nx,ny;
    if(s->type==BI_FOOTY){float a=atan2f(s->vy,s->vx);if(s->near>=0&&s->age>.12f){BK*t=&bk[s->near];if(!t->out&&t->hide<=0){float w=wrapa(atan2f(t->y-s->y,t->x-s->x)-a);a+=clampf(w,-3.5f*dt,3.5f*dt);}}s->vx=fm_cosf(a)*238;s->vy=fm_sinf(a)*238;}
    if(s->type!=BI_SOAP||!s->ground){s->x+=s->vx*dt;s->y+=s->vy*dt;
      if(arena_push(&s->x,&s->y,s->z,4.5f,&nx,&ny)){if(s->type==BI_FOOTY){s->on=0;puff(s->x,s->y,s->z+5,0xFFD93A,14,60,50,2.8f);bsnd(141,.7f,1,s->x,s->y);continue;}
        float d=s->vx*nx+s->vy*ny;if(d<0){s->vx-=2*d*nx;s->vy-=2*d*ny;if(s->type==BI_BALL)bsnd(137,.6f,.95f+frand(.12f),s->x,s->y);else{s->vx*=.3f;s->vy*=.3f;}}}
      s->vz-=GRAV*1.4f*dt;s->z+=s->vz*dt;float g=arena_support(s->x,s->y,s->z+3,NULL,NULL);if(s->z<=g){s->z=g;if(s->type==BI_SOAP){s->ground=1;s->vx=s->vy=0;}else if(s->vz<-70){if(s->type==BI_BALL)bsnd(137,.3f,1.1f,s->x,s->y);s->vz*=-.42f;}else s->vz=s->type==BI_BALL?26:0;}}
    if(s->type==BI_BALL)s->spin+=dt*21;
    for(int k=0;k<nbk&&s->on;k++){BK*c=&bk[k];if(c->out||c->hide>0||(k==s->owner&&s->age<(s->type==BI_FOOTY?9:s->type==BI_SOAP?.9f:.45f)))continue;float dx=c->x-s->x,dy=c->y-s->y,dz=c->z-s->z,R=s->type==BI_SOAP?11:12.5f;if(dx*dx+dy*dy>R*R||dz>9||dz<-14)continue;
      if(c->immune>0&&c->can<=0&&s->type==BI_SOAP)continue;int h=knock(c,&bk[s->owner],s->type);s->on=0;if(!h)puff(s->x,s->y,s->z+4,s->type==BI_SOAP?0xFFC4DA:0xFF9A3A,8,36,30,2.4f);if(s->type==BI_FOOTY)bsnd(141,.5f,1.1f,s->x,s->y);}
    if(s->on&&s->type!=BI_SOAP)for(int k=0;k<NBSHOT;k++){BShot*o=&bshot[k];if(k==i||!o->on||(o->type!=BI_SOAP&&o->owner==s->owner))continue;float dx=o->x-s->x,dy=o->y-s->y;if(dx*dx+dy*dy<90&&absf(o->z-s->z)<12&&o->age>.1f){o->on=s->on=0;puff(s->x,s->y,s->z+4,0xFFFFFF,12,50,46,2.6f);bsnd(141,.5f,1.25f,s->x,s->y);break;}}}
}
void battle_update(float dt){
  for(int i=0;i<nbk;i++){BK*c=&bk[i];c->noticeLeft-=dt;c->flash=maxf(0,c->flash-dt);}
  if(count_>0){int o=(int)ceilf(count_);count_=maxf(0,count_-dt);if((int)ceilf(count_)!=o){if(count_>0)snd(100,.5f,.9f);else{snd(101,.55f,.72f);snd(100,.5f,1.76f);}}return;}
  battleClock+=dt;clock_=battleClock;
  for(int i=0;i<NBPUFF;i++)if(bpuff[i].on){BPuff*f=&bpuff[i];f->age+=dt;f->vz-=120*dt;f->x+=f->vx*dt;f->y+=f->vy*dt;f->z+=f->vz*dt;if(f->age>f->life)f->on=0;}
  for(int i=0;i<A.nBox;i++)boxT[i]=maxf(0,boxT[i]-dt);
  for(int i=0;i<nbk;i++){BK*c=&bk[i];if(c->out)continue;
#define DEC(f) c->f=maxf(0,c->f-dt)
    DEC(boost);DEC(can);DEC(hide);DEC(spin);DEC(immune);DEC(settle);DEC(delay);DEC(splash);Pad cp,*in;if(c->cpu){cpu(c,dt,&cp);in=&cp;}else in=&pads_[i];
#ifdef DEMO
    if(!c->cpu){cpu(c,dt,&cp);in=&cp;}
#endif
    if(battleOver){cp=(Pad){0};in=&cp;}
    if(in->item){in->item=0;use(c,in->y>0,in->y<0);}
    move(c,dt,in);
    for(int k=0;k<A.nBox&&!c->hold;k++)if(boxT[k]<=0&&c->spin<=0){float*b=A.box[k],dx=b[0]-c->x,dy=b[1]-c->y;if(dx*dx+dy*dy<190&&absf(b[2]-c->z)<17){boxT[k]=7;roll(c);puff(b[0],b[1],b[2]+6,0x2FC4B4,10,46,46,2.6f);bsnd(irand(2)?61:62,.55f,.95f+frand(.1f),c->x,c->y);if(!c->cpu)say(c,"%s",BNAME[c->item]);}}}
  for(int i=0;i<nbk;i++)for(int j=i+1;j<nbk;j++){BK*a=&bk[i],*b=&bk[j];if(a->out||b->out||a->hide>0||b->hide>0||absf(a->z-b->z)>11)continue;float dx=a->x-b->x,dy=a->y-b->y,d=sqrtf(dx*dx+dy*dy);if(d>13.5f)continue;if(d<.1f){dx=1;d=1;}dx/=d;dy/=d;
    if(a->can>0&&b->can<=0){knock(b,a,BI_CAN);}else if(b->can>0&&a->can<=0){knock(a,b,BI_CAN);}
    float p=(13.5f-d)*.5f;a->x+=dx*p;a->y+=dy*p;b->x-=dx*p;b->y-=dy*p;float rv=absf(a->v-b->v)*.35f+34;if(ck(CK_RUBBER))rv*=3;a->kx+=dx*rv*.5f;a->ky+=dy*rv*.5f;b->kx-=dx*rv*.5f;b->ky-=dy*rv*.5f;if(battleClock>lastBump+.4f){lastBump=battleClock;bsnd(48,.4f,1,a->x,a->y);}}
  shots_step(dt);
  int n=alive(),hu=0;for(int i=0;i<nbk;i++)hu+=!bk[i].cpu&&!bk[i].out;
  if(!battleOver&&(n<=1||!hu)){battleOver=1;overT=n<=1?2.2f:1.6f;int b=-1;for(int p=1;p<=n;p++){int m=-1;for(int i=0;i<nbk;i++)if(!bk[i].out&&!bk[i].place&&(m<0||bk[i].balloons>bk[m].balloons||(bk[i].balloons==bk[m].balloons&&bk[i].pops>bk[m].pops)))m=i;if(m>=0){bk[m].place=p;if(p==1)b=m;}}
    if(b<0)for(int i=0;i<nbk;i++)if(bk[i].place==1)b=i;battleWinner=b;if(b>=0){wins[b]++;bk[b].wins=wins[b];}snd(152,.75f,1);if(b>=0)say(&bk[b],"You win!");}
  if(battleOver&&overT>0){overT-=dt;if(battleWinner>=0&&irand(5)==0){BK*w=&bk[battleWinner];static const uint32_t cf[4]={0xffc94d,0x7cebff,0xff6a5e,0x74f5a6};puff(w->x,w->y,w->z+14,cf[irand(4)],2,50,80,2.2f);}if(overT<=0){extern void battle_finished(void);battle_finished();}}
}
BK*battle_eye(int seat){BK*c=&bk[seat];if(!c->out||battleClock<c->outT+1.4f)return c;if(battleWinner>=0)return &bk[battleWinner];if(c->stunk&&!bk[c->stunk-1].out)return &bk[c->stunk-1];for(int i=0;i<nbk;i++)if(!bk[i].out)return &bk[i];return c;}
// ---- on-screen information
static void dot(float x,float y,float r,color_t c){rectc(x-r,y-r+1,2*r,2*r-2,c);rectc(x-r+1,y-r,2*r-2,2*r,c);}
static void bmap(float cx,float cy,float size){
  panel(cx-size/2-2,cy-size/2-2,size+4,size+4,RGBA32(10,18,48,225),RGB(0x40609a));rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_combiner(RDPQ_COMBINER_TEX);rdpq_tex_upload_tlut(A.mpal,0,256);
  for(int r=0;r<2;r++){surface_t s=surface_make(A.mpx+r*31*64,FMT_CI8,64,32,64);rdpq_tex_upload(TILE0,&s,NULL);__rdpq_texture_rectangle_scaled_fx(TILE0,(int)((cx-size/2)*4),(int)((cy-size/2+r*size/2)*4),(int)((cx+size/2)*4),(int)((cy-size/2+(r+1)*size/2)*4),0,0,63*32,31*32);}ui_mode();float k=size/1088;
  for(int i=0;i<A.nBox;i++)if(boxT[i]<=0){float x=cx+(A.box[i][0]-512)*k,y=cy+(A.box[i][1]-512)*k;rectc(x-1.5f,y-1.5f,3,3,RGB(0x08312e));rectc(x-.5f,y-.5f,1.5f,1.5f,RGB(0x3ff0dc));}
  for(int i=0;i<nbk;i++){BK*c=&bk[i];if(c->out||c->hide>0)continue;float x=cx+(c->x-512)*k,y=cy+(c->y-512)*k;dot(x,y,size>70?4.4f:3.4f,RGB(0x0a1230));dot(x,y,size>70?3.4f:2.4f,RGB(PCOL[i]));}
}
static const char*const PL[5]={"","1ST","2ND","3RD","4TH"};
extern void loon(int f,float x,float y,float s,int on);extern void lights(float x,float y,float s);
void battle_hud(int seat,BK*eye,int vx,int vy,int vw,int vh){
  BK*me=&bk[seat];int q=vw<200,sp=vh<200;float mx=vx+vw/2;rdpq_set_scissor(vx,vy,vx+vw,vy+vh);ui_mode();if(me->flash>0)rectc(vx,vy,vw,vh,RGBA32(250,87,89,(int)(me->flash*560)));
  float s=q?11:sp?14:18,O,T_=vy+(sp?(vy?5:9):12);int lf=q?!vx:1;O=lf?vx+14:vx+vw-14;
  if(me->out){if(eye!=me){txt(F_S,PTXT[eye->seat],1,(int)mx,vy+vh-(vy||!sp?14:8),"Watching %s",NAMES[eye->id]);txt(q?F_M:F_L,C_GOLD,1,(int)mx,(int)T_+18,"%s",me->place?PL[me->place]:"OUT");}else txt(F_L,C_RED,1,(int)mx,vy+vh/2,"Out!");return;}
  float pw=s*3+(q?8:12)+(q?17:24),px=lf?O-3:O-pw+3;panel(px,T_-2,pw,s*1.25f+6,RGBA32(12,24,54,190),RGB(PCOL[seat]));txt(q?F_S:F_M,PTXT[seat],0,(int)(px+5),(int)(T_+s*.62f+(q?5:6)),"P%d",seat+1);
  for(int i=0;i<3;i++)loon(seat,px+pw-4-s*(2.5f-i),T_+1,s,i<me->balloons);
  float is=q?20:sp?24:30;if(me->hold){float ix=q?mx+(lf?9:-9):mx;panel(ix-is/2-3,T_-2,is+6,is+5,RGBA32(12,24,54,205),RGB(PCOL[seat]));bicon(me->item,ix+.5f,T_+is/2+.5f,is,gt);}
  float tl=me->can>0?me->can:me->hide;if(tl>0&&(tl>1.5f||((int)(gt*8)&1))){float w=pw-4,x=px+2,y=T_+s*1.25f+9;panel(x-2,y-2,w+4,7,RGBA32(10,20,48,215),me->can>0?RGB(0xffb01e):RGB(0x9aa6e0));rectc(x,y,w*minf(1,tl/(me->can>0?7:6.5f)),3,me->can>0?RGB(0xffb01e):RGB(0x9aa6e0));}
  if(count_>0||battleClock<.8f)lights(mx,vy+(q?46:sp?48:72),q?.55f:sp?.75f:1);
  else if(me->noticeLeft>0){if(sp)txt(F_S,C_GOLD,1,(int)mx,vy+vh-(vy||!sp?14:8),"%s",me->notice);else{int w=strlen(me->notice);float W=w*6.6f+24;panel(mx-W/2,vy+52,W,17,RGBA32(10,20,48,215),RGB(0xffc94d));txt(F_S,C_GOLD,1,(int)mx,vy+64,"%s",me->notice);}}
  if(me->drift>0){int rd=me->drift>.78f;float w=q?44:74,x=mx-w/2,y=vy+vh-(q?(vy?26:22):sp?26:24);panel(x-2,y-2,w+4,q?7:9,RGBA32(10,20,48,215),rd?RGB(0xffc94d):RGB(0x7cebff));rectc(x,y,w*minf(1,me->drift/.78f),q?3:5,rd?RGB(0xffc94d):RGB(0x7cebff));}
}
static void card(int i,float x,float y,float w){BK*c=&bk[i];panel(x,y,w,17,c->out?RGBA32(20,28,54,220):RGBA32(24,44,92,235),RGB(PCOL[i]));txt(F_S,c->out?C_GREY:PTXT[i],0,(int)x+5,(int)y+12,"%s",NAMES[c->id]);if(c->out)txt(F_S,C_GREY,2,(int)(x+w-5),(int)y+12,"%s",PL[c->place]);else for(int k=0;k<3;k++)loon(i,x+w-6-9*(2.5f-k),y+2.5f,9,k<c->balloons);}
void battle_shared(float dt){
  (void)dt;rdpq_set_scissor(0,0,320,240);
  if(split==3){ui_mode();rectc(160,120,160,120,RGB(0x0c1636));rectc(160,120,160,40,RGB(0x101d47));bmap(278,180,60);for(int i=0;i<nbk;i++)card(i,166,130+i*23+(nbk<4?12:0),76);}
  if(split){ui_mode();rectc(0,119,320,2,RGB(0x0a1230));if(split>2)rectc(159,0,2,240,RGB(0x0a1230));}
  if(!sv.radar||state==S_BEND)return;if(split==4||split==2)bmap(split==4?160:287,120,split==4?44:46);else if(!split){bmap(48,190,66);if(state==S_BATTLE)for(int i=0;i<nbk;i++)if(i)card(i,230,150+i*19,78);}
}
