#include "lk.h"
Car cars[NCARS]; Shot shots[48]; Ring rings[4]; Spark sparks[80]; Box boxes[12]; uint8_t rowTaken[4][5];
float clock_,count_,gt; int raceOver,finishPlace,nFinish; Car*finish[NCARS]; Pad pads_[4]; Gate gates[3]; int earned; Car*rival,*rival2; static int coinLimit; static float lastBump;
#define TOPS 191.0f
#define BOOSTS 244.0f
#define HOPT (ck(CK_MOON)?.5f:.19f)
#define AIRT (ck(CK_MOON)?1.9f:.85f)   /* time in the air after a ramp */
#define FAST (ck(CK_TURBO)?1.3f:1)
#define me1 (&cars[0])
#define D1 .78f   /* drift charge needed for each size of turbo */
#define D2 1.55f
#define D3 2.35f
#define DMAX 2.4f
#define TRICKT .46f
#define TRICKS 160
#define ROLLT .8f     /* the crate's lucky dip */
int drift_tier(float d){return d>D3?3:d>D2?2:d>D1?1:0;}
static inline float follow(float a,float b,float r,float dt){return a+(b-a)*(1-fm_expf(-r*dt));}
int coin_limit(void){return coinLimit;}
float coin_mult(Car*c){return 1+c->run.total*.003f;}
int featured(Car*c){return c&&(c==rival||c==rival2);}
float jump_h(Car*c){int m=ck(CK_MOON);return c->air>0?fm_sinf(PI_*c->air/AIRT)*(m?2.5f:1):c->hop>0?(m?.85f:.32f)*fm_sinf(PI_*c->hop/HOPT):0;}
float chassis(Car*c){return c->nose+(c->slide?.19f:.27f)*c->wheel*minf(1,c->v/54)+c->slide*.38f;}
float cam_angle(Car*c){return tangent(c->s)+c->camera;}
int visible_lap(Car*m,float s){return clampi((int)floorf((m->s-s)/T.L+.5f),0,2);}
static void say(Car*c,const char*f,...){if(!c->player)return;va_list v;va_start(v,f);vsnprintf(c->run.notice,48,f,v);va_end(v);c->run.noticeLeft=1.65f;}
static void burst(Car*c,uint32_t col,int n){n=(n+1)/2;for(int i=0;i<80&&n>0;i++)if(!sparks[i].on){float a=frand(TAU),v=frand(44)+10;sparks[i]=(Spark){c->s,c->x,fm_cosf(a)*v+c->v*.6f,fm_sinf(a)*v,frand(45)+10,0,n%4?col:0xFFF5DB,1,0,-1};n--;}}
static void coin_glint(Car*c){for(int i=0,n=0;i<80&&n<4;i++)if(!sparks[i].on){int s=n&1?1:-1;sparks[i]=(Spark){c->s+2*n,c->x+s*7,c->v*.68f,s*(6+frand(10)),14+n*6,0,0xFFE060,1,1,-1};n++;}}
static int near_driver(float s,float r){for(int p=0;p<humans();p++)if(absf(gap(s,cars[p].s))<r)return 1;return 0;}
static void bank_coins(Car*c,int n){
  Run*r=&c->run;int turbo=r->total%5+n>=5;r->total+=n;r->lastCoinAt=clock_;coin_glint(c);static const uint8_t bell[4]={16,40,42,41};static const float st[6]={1,1,1.122f,1.26f,1.498f,1.682f};
  int ix=turbo?5:r->total%5;snd(bell[(r->total>0?(r->total-1)/5:0)&3],.55f,st[ix]);if(turbo){snd(44,.45f,1);c->boost=maxf(c->boost,2.1f);}
  if(n>1)say(c,"JACKPOT  +%d COINS",n);else if(turbo)say(c,"TURBO!  TOP SPEED +%d.%d%%",r->total*3/10,r->total*3%10);
}
static void setup_driver(Car*c,int seat){c->player=seat;memset(&c->run,0,sizeof(Run));c->run.lastCoinAt=-9;c->nose=c->yaw=c->camera=c->wheel=c->slide=c->drift=c->hop=0;c->heading=c->velocity=tangent(c->s);}
static void reset_handling(Car*c){c->nose=c->yaw=c->camera=c->wheel=c->slide=c->drift=c->hop=0;c->skidding=c->shifted=0;c->heading=c->velocity=tangent(c->s);c->steerTime=0;}
// The computer at a player's controls: the title screen's demo, test builds and ghosts
void autopilot(Car*c,Pad*q,int seat){
  float bend=wrapa(tangent(c->s+120)-tangent(c->s+20)),want=clampf(bend*30,-24,24),near=190;
  for(int i=0;i<T.nPad+T.nRamp;i++){SX*p=i<T.nPad?&T.pads[i]:&T.ramps[i-T.nPad];float d=gap(p->s,c->s);if(d>0&&d<near&&absf(p->x-c->x)<44){near=d;want=p->x;}}
  float e=wrapa(tangent(c->s+62)-c->heading)*2.3f+clampf((want-c->x)*.02f,-.5f,.5f);
  q->x=clampf(e,-1,1);q->gas=1;q->brake=0;q->back=0;q->a=count_<(float[]){1.95f,1.4f,9,.9f}[seat&3];
  float cv=absf(wrapa(tangent(c->s+150)-tangent(c->s+8)));q->drift=c->slide?(absf(e)>.18f&&cv>.30f&&signf(e)==c->slide):(cv>.62f&&absf(e)>.42f&&c->air<=0);if(c->air>.4f&&!c->trick)q->drift=((int)(clock_*9)&1);
  if(c->hold&&c->delay<=0&&frand(1)<.02f)q->item=1;
}
static uint32_t line_mask(float p){uint32_t m=0;for(int i=0;i<T.nPad+T.nRamp;i++)if(frand(1)<p)m|=1u<<i;return m;}
void race_start(void){
  memset(cars,0,sizeof cars);memset(shots,0,sizeof shots);memset(rings,0,sizeof rings);memset(sparks,0,sizeof sparks);memset(rowTaken,0,sizeof rowTaken);
  cheated=(ckOn&CK_GAME)!=0;clock_=0;finT=0;fx_reset();count_=3.4f;nFinish=0;raceOver=0;finishPlace=0;rival=rival2=NULL;earned=0;lastBump=-9;static const float pc[3]={-14,0,6};float pace=pc[sv.pace];
  coinLimit=T.nCoin;if(T.id==11)for(int i=0;i<T.nShow;i++)if(T.shows[i].type==SH_TARGET)coinLimit+=3;
  int pool[18],np=0,rs=story?16:roster_size();int H=humans();for(int i=0;i<rs;i++){int t=0;for(int p=0;p<H;p++)t|=i==picks[p];if(!t)pool[np++]=i;}
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];int id;if(mode==M_GP)id=gpId[i];else if(i<H)id=picks[i];else{int k=irand(np);id=pool[k];pool[k]=pool[--np];}
    c->id=id;c->s=-16-(7-i)/2*28;c->x=i&1?20:-20;if(H>2&&i<H){c->s=-100;c->x=(i-(H-1)*.5f)*22;} // three or four players share the back row, so nobody gets a head start
    c->top=168+(mode==M_GP?gpTop[i]+frand(3):frand(16))+pace;c->lane=frand(74)-37;c->item=-1;c->struck=-1;c->fruitLap=-1;}
  if(story){int id=CH[campaign][stage].rival;for(int i=1;i<8;i++)if(cars[i].id==id)cars[i].id=cars[7].id;rival=&cars[7];rival->id=id;
    if(campaign==2&&stage==14){for(int i=1;i<7;i++)if(cars[i].id==1)cars[i].id=cars[6].id;rival2=&cars[6];rival2->id=1;}
    for(int i=1;i<8;i++){Car*c=&cars[i];int f=featured(c);c->top=(f?176+stage*1.15f+(stage==14?2:0):167+stage*.8f+frand(13))+pace;if(f)c->lane=rival2?(c==rival2?-15:15):0;c->line=line_mask(f?.22f+.036f*stage:.12f+.017f*stage);}
    static const float gs[3]={.24f,.51f,.81f};static const float gx[3]={-29,25,0};for(int i=0;i<3;i++)gates[i]=(Gate){T.L*(gs[i]+.026f*fm_sinf(course*3+i)),gx[i],1<<i};
  }else{static const float lp[3]={.16f,.3f,.48f};for(int i=H;i<8;i++)cars[i].line=line_mask(lp[sv.pace]);}
  for(int p=0;p<H;p++)setup_driver(&cars[p],p+1);
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];c->set=set_for(c->id,variant_of(c->id));int human=c->player||(c->id==pick);kart_pals_load(i,c->set,human?sv.paint[c->id]:0);kart_preload(c->set,0);}
  if(split==3)minis_build();if(mode==M_TT){for(int i=1;i<NCARS;i++){cars[i].done=1;cars[i].doneT=99;cars[i].finishTime=1e6f;cars[i].s=-1e5f;}cars[0].x=0;cars[0].item=16;cars[0].charges=3;cars[0].hold=1;}if(attract)count_=1.1f;
  for(int i=0;i<T.nBox;i++)boxes[i]=(Box){T.boxes[i].s,T.boxes[i].x,i/3,0,0};
}
// a row has three crates, so with three or four players each one sees their own set
int can_collect(Box*b,Car*c,int lap){if(mode==M_TT)return 0;int bit=1<<lap;return ((split>2&&c->player)||!(b->taken&bit))&&!(rowTaken[b->row][c->player]&bit)&&(lap!=c->lap||!(b->passed>>(c-cars)&1));}
static void roll(Car*c){
  int ahead=0;for(int i=0;i<NCARS;i++)if(cars[i].s>c->s)ahead++;static const int8_t t1[6]={16,16,17,18,20,21},t2[7]={16,17,18,19,19,20,21};
  c->item=frand(1)<.44f?(c->id>=16?c->id+6:c->id):ahead>3?t1[irand(6)]:t2[irand(7)];
  if(c->player&&c->item==21){int any=0;for(int i=0;i<T.nCoin;i++)if(!(c->run.coins>>i&1))any=1;if(!any)c->item=16;}
  if(ck(CK_BALLS))c->item=2;c->charges=c->item==16?2:1;
}
static const uint8_t WSND[25]={120,52,78,76,53,77,86,54,121,55,56,122,75,123,124,79,45,58,110,125,57,126,127,74,85};
static void hit(Car*c,Car*owner,float d,int id){
  if(c->done||c->air>0)return;
  if(c->immune>0){if(c->player&&(c->guard>0||c->sun>0)&&c->deflect<=0){c->deflect=.6f;snd(110,.45f,.91f);say(c,"BLOCKED!");}return;}
  int rec=story&&featured(c)&&owner!=me1;c->v*=rec?.77f:.68f;c->spin=c->spinTime=minf(.52f,d*(rec?.65f:.78f));c->immune=c->spin+(c->player?3.5f:rec?2.6f:1.6f);c->struck=id;burst(c,HUES[id],22);if(c->player){c->run.flash=.23f;c->shake=1;}fx_event(c,1);if(id==9)c->wrapped=1.2f;
  if(c->player)say(c,"%s: %s",NAMES[owner->id],POWERS[id][0]);if(owner->player)say(owner,"Hit %s!",NAMES[c->id]);
  if(c->player||owner->player){static const uint8_t hs[25]={57,52,56,76,53,48,91,48,49,55,99,47,75,49,124,79,47,111,49,125,57,58,57,56,91};snd_at(c->s,c->x,hs[id],.5f,.91f+frand(.18f));snd_at(c->s,c->x,irand(2)?22:47,.45f,.9f+frand(.2f));}
}
static void fire(Car*c,int id,float sp,float side,float life){for(int i=0;i<48;i++)if(!shots[i].on){shots[i]=(Shot){id,c,c->s+(sp<0?-14:10),c->x,sp>200?sp*FAST:sp,side,side,side/170,life,0,1,1u<<(c-cars),1,0};return;}}
static void sweep(Car*c,int id){for(int i=0;i<4;i++)if(!rings[i].on){rings[i]=(Ring){c,id,1,.65f,id==3?106:id==15?145:165,c->s,c->x,1u<<(c-cars)};return;}}
static void use(Car*c){
  int endless=ck(CK_ENDLESS)&&c->player;if(c->rollT>0)return;if(!c->hold||c->spin>0||c->done||(endless&&c->throwT>0))return;int id=c->item>=0?c->item:c->id;if(!endless)c->charges--;if(c->charges<0)c->charges=0;c->hold=c->charges>0;if(!c->hold)c->item=-1;
  c->throwT=.36f;c->delay=1.1f;burst(c,HUES[id],8);if(c->player){snd(WSND[id],.6f,.95f+frand(.1f));say(c,"%s",POWERS[id][0]);}else if((id==6||id==24)&&near_driver(c->s,140))snd_at(c->s,c->x,84,.4f,1);
#define MX(f,v) c->f=maxf(c->f,v)
  switch(id){
  case 24:fire(c,id,347,0,3.1f);break; case 23:MX(magnet,6);MX(boost,2.8f);break; case 22:MX(boost,2.25f);MX(immune,3);c->guard=c->immune;break;
  case 16:c->turbo=c->boost=maxf(c->boost,.1f)+1.65f;break; case 17:for(int i=-1;i<=1;i++)fire(c,id,310,i*117,3);break; case 18:c->guard=5;MX(immune,5);break;
  case 19:fire(c,id,-35,0,10);break; case 20:sweep(c,id);break; case 21:c->magnet=9;MX(boost,c->player?1.2f:2.6f);break; case 0:c->skill=c->boost=4;break;
  case 1:fire(c,id,-85,0,4);break; case 2:for(int k=-2;k<=2;k++)fire(c,id,285,33*k,2);break; case 3:case 15:sweep(c,id);MX(boost,id==3?1.7f:.9f);break;
  case 4:for(int k=-1;k<=1;k++)fire(c,id,-1,k*60,9);break; case 5:fire(c,id,245,-29,3);fire(c,id,245,29,3);break; case 6:case 9:case 14:fire(c,id,285,0,4);break;
  case 7:for(int k=-3;k<=3;k++)fire(c,id,270+frand(40),k*26+frand(9),1.85f);break; case 8:c->sun=c->immune=6;MX(boost,1.4f);break; case 10:fire(c,id,300,40,3.7f);break;
  case 11:case 13:c->skill=id==11?2.7f:1.8f;MX(boost,c->skill);MX(immune,c->skill);break; case 12:for(int k=-1;k<=1;k++)fire(c,id,235,k*50,3.4f);break;}
}
static void speed_step(Car*c,float dt,int human,int assist,int brake,int gas,int off){
  float pace=0;for(int p=0;p<humans();p++)pace+=cars[p].s/humans();float target=human?TOPS*coin_mult(c):c->top*(TOPS/177)+clampf((pace-c->s)*.018f,-3,6);
  if(c->boost>0)target=assist?255:BOOSTS;else if(off&&c->air<=0)target*=.60f;if(brake||!gas)target=0;if(c->spin>0)target=32;target*=FAST;
  float acc=c->boost>0?335:183-99*minf(1,c->v/TOPS),dec=brake?335:c->spin>0?207:off?176:!gas?72:126;c->v+=clampf(target-c->v,-dt*dec*FAST,dt*acc*FAST);
}
static void drive(Car*c,float dt,Pad*in,int brake,int off){
  int shift=in->drift;float input=in->x,steer=absf(input)<.028f?0:input;c->hop=maxf(0,c->hop-dt);
  if(shift&&!c->shifted&&c->air<=0&&c->spin<=0&&c->v>54){c->hop=HOPT;snd(60,.35f,1.6f+frand(.24f));}c->shifted=shift;
  if(c->spin>0)c->wheel=c->slide=c->hop=c->drift=c->trick=c->tricked=0;
  if(c->air>.30f&&shift&&!c->shiftedAir&&!c->tricked){c->tricked=1;c->trick=c->trickLen=minf(TRICKT,c->air-.05f);c->trickDir=in->x<0?-1:1;snd(TRICKS,.5f,1);burst(c,0xFFE98A,10);} // tap R off a ramp
  c->shiftedAir=shift;c->trick=maxf(0,c->trick-dt);
  if(!c->slide&&shift&&absf(steer)>.09f&&c->v>64&&c->spin<=0&&c->air<=0)c->slide=signf(steer);
  if(c->slide&&(!shift||brake||c->v<52)){int t=drift_tier(c->drift);if(t&&!brake&&!off){static const float bt[4]={0,.78f,1.25f,1.9f};c->run.drifts++;c->boost=maxf(c->boost,bt[t]);snd(t>2?44:45,.5f,1+.1f*t);if(t>1){say(c,t>2?"ULTRA TURBO!":"SUPER TURBO!");fx_event(c,3);}}c->slide=c->drift=0;}
  if(c->slide){int t=drift_tier(c->drift);c->drift=minf(DMAX,c->drift+dt*(off?.4f:c->drift>D1?.80f:1.38f));if(drift_tier(c->drift)>t)snd(102,.35f,1.13f+.17f*drift_tier(c->drift));}
  float prev=c->wheel;c->wheel=c->spin>0?0:steer;if(prev*input<=0)c->steerTime=0;c->steerTime=steer?minf(.25f,c->steerTime+dt):0;
  float rate=(ck(CK_TURBO)?1.15f:1)*(c->slide?2.05f:1.56f)*(.63f+.37f*c->steerTime/.25f),mt=minf(1,c->v/40);c->heading=wrapa(c->heading+steer*rate*mt*(c->air>0?.55f:1)*dt);
  float slip=wrapa(c->heading-c->velocity);c->velocity=wrapa(c->heading-slip*fm_expf(-dt*(c->slide?5.4f:c->air>0?7:23)));
  float tr=wrapa(c->velocity-tangent(c->s)),curve=wrapa(tangent(c->s+14)-tangent(c->s-14))/28,nx=c->x+fm_sinf(tr)*c->v*dt;int wall=absf(nx)>81;c->x=clampf(nx,-81,81);if(wall){if(c->v>90)c->shake=maxf(c->shake,.45f);c->v=minf(c->v,48);}
  c->s+=dt*c->v*maxf(0,fm_cosf(tr))/clampf(1-curve*c->x,.6f,1.5f);float road=tangent(c->s);c->nose=wrapa(c->heading-road);c->yaw=wrapa(c->velocity-road);c->camera=c->yaw;
  c->skidding=c->air<=0&&c->hop<=0&&c->v>45&&(c->slide||brake);
}
static void drive_ai(Car*c,float dt){
  float bend=wrapa(tangent(c->s+98)-tangent(c->s+15)),target=c->lane*.84f+10*fm_sinf(clock_*.92f+c->id*11)+clampf(bend*34,-21,21),near=160;
  for(int i=0;i<T.nPad+T.nRamp;i++)if(c->line>>i&1){SX*p=i<T.nPad?&T.pads[i]:&T.ramps[i-T.nPad];float d=gap(p->s,c->s);if(d>0&&d<near){near=d;target=p->x;}}
  if(!c->hold&&near==160){float sc=1e9;for(int i=0;i<T.nBox;i++){Box*b=&boxes[i];float d=gap(b->s,c->s),cost=absf(b->x-target);if(d>0&&d<126&&cost<32&&cost<sc&&can_collect(b,c,c->lap)){target=b->x;sc=cost;}}}
  for(int i=0;i<NCARS;i++){Car*o=&cars[i];if(o==c||o->done||o->air>0)continue;float d=gap(o->s,c->s);if(d>0&&d<38&&absf(o->x-target)<15){float side=absf(o->x)>31?-signf(o->x):target>o->x?1:-1;target=o->x+side*19;break;}}
  float tight=wrapa(tangent(c->s+70)-tangent(c->s-6));c->slide=c->air<=0&&c->spin<=0&&!c->done&&c->v>110&&absf(tight)>(c->slide?.24f:.40f)?signf(tight):0;c->drift=c->slide?minf(1.9f,c->drift+dt*.95f):0;c->trick=maxf(0,c->trick-dt);
  float aim=clampf((clampf(target,-50,50)-c->x)*.024f,-.42f,.42f);c->yaw=c->spin>0?0:follow(c->yaw,aim,13,dt);if(c->hold&&c->delay<=0)use(c);
  c->x=clampf(c->x+c->v*fm_sinf(c->yaw)*dt,-81,81);float curve=wrapa(tangent(c->s+14)-tangent(c->s-14))/28;c->s+=dt*c->v*fm_cosf(c->yaw)/clampf(1-curve*c->x,.6f,1.5f);
}
static void reset_road(Car*c){if(count_>0||c->done)return;c->x=clampf(c->x,-44,44);c->v=minf(c->v,42);c->air=c->boost=c->turbo=c->spin=c->settle=0;reset_handling(c);c->immune=maxf(c->immune,1);say(c,"BACK ON TRACK");}
float show_lane(Show*o,int l){float ph=clock_*(.85f+l*.15f)+o->j*1.8f+l*2;static const float ft[3]={-24,24,0};
  switch(T.id){case 0:case 12:return fm_sinf(ph)*18;case 2:return 0;case 3:case 4:case 10:return 40*fm_sinf(ph*1.45f);case 14:return ft[l%3]*(o->j?-1:1);case 13:return 32*fm_sinf(l*2+o->j);default:return fm_sinf(ph)*34;}}
float hoop_lane(int j,int lap){return lap==1?-T.hoops[j].x:lap==2?HOOPL[T.id][2-j]*(T.mir?-1:1):T.hoops[j].x;}
static const char*ACTN(void){return COURSE[T.id][2];}
static void show_step(Car*c,float dt,float prev){
  if(c->s<0||c->spin>0||c->lap>2)return;int human=c->player,cc=T.id;
  if(cc==7||cc==9){int zi=-1;for(int i=0;i<T.nZone;i++)if(absf(gap(c->s,T.zones[i].s))<T.zones[i].x)zi=i;if(zi<0){c->rail=0;return;}
    if(cc==9){if(c->slide){int t=drift_tier(c->drift);c->drift=minf(DMAX,c->drift+dt*1.38f);if(human&&drift_tier(c->drift)>t)snd(102,.35f,1.13f+.17f*drift_tier(c->drift));}return;}
    float side=(c->lap+zi)&1?-1:1;c->rail=absf(c->x-side*30)<14?c->rail+dt:0;if(c->rail>.38f){c->boost=maxf(c->boost,.88f);if(human&&c->rail-dt<=.38f){say(c,"EXPRESS LINE!");snd(46,.5f,1);burst(c,0x89E5FB,15);}}return;}
  for(int i=0;i<T.nShow;i++){Show*o=&T.shows[i];if(o->type!=SH_TARGET)continue;float s=o->s+c->lap*T.L;if(prev>=s||c->s<s||absf(c->x-show_lane(o,c->lap))>T.laneW)continue;
    char msg[40];snprintf(msg,40,"%s!",ACTN());int sd=46;
    switch(cc){
    case 15:c->magnet=maxf(c->magnet,3);c->boost=maxf(c->boost,1.3f);strcpy(msg,"FETCH!  MAGNET BOOST");sd=74;break;
    case 3:case 6:c->immune=maxf(c->immune,4);c->guard=c->immune;sd=110;strcpy(msg,"BUBBLE GUARD");break;
    case 4:if(c->fruitLap!=c->lap){c->fruitLap=c->lap;c->fruit=0;}c->fruit++;if(c->fruit<3){sprintf(msg,"BERRIES  %d/3",c->fruit);sd=16;}else{c->fruit=0;c->boost=maxf(c->boost,2.3f);strcpy(msg,"JAM TURBO!");}break;
    case 8:{int any=0;for(int k=0;k<T.nCoin;k++)if(!(c->run.coins>>k&1))any=1;if(human&&!any){c->boost=maxf(c->boost,1.3f);strcpy(msg,"PETAL BOOST!");}else{c->magnet=7;sd=61;strcpy(msg,"PETAL MAGNET");}}break;
    case 10:case 13:if(!c->hold&&human){c->item=cc==13?6:16;c->hold=1;c->charges=cc==13?1:2;strcpy(msg,cc==13?"MARK!  GOLDEN FOOTY":"SPECIAL DELIVERY!");sd=cc==13?90:61;}else c->boost=maxf(c->boost,.88f);break;
    case 11:c->boost=maxf(c->boost,1.1f);strcpy(msg,"BUMPER BOOST!");if(human&&!(c->run.paid>>i&1)){c->run.paid|=1u<<i;bank_coins(c,3);msg[0]=0;sd=0;}break;
    case 14:if(!human)continue;if(!c->hold){c->item=24;c->hold=1;c->charges=1;sd=90;c->cheer=1.2f;strcpy(msg,"RED FOOTY!");}else{c->boost=maxf(c->boost,.88f);strcpy(msg,"ITEM HELD  TURBO!");}break;
    case 2:case 5:c->boost=maxf(c->boost,1.55f);break;
    default:if(c->air<=0&&c->v>70)c->air=AIRT;c->boost=maxf(c->boost,1.15f);sd=129;}
    if(human){if(msg[0])say(c,"%s",msg);burst(c,COURSE_COL[cc],14);if(cc==0||cc==12)snd(128,.55f,.91f+frand(.18f));else if(sd)snd(sd,.5f,.95f+frand(.1f));}
  }
}
static void challenge(Car*c){
  if(c!=me1||!story||c->lap>=3)return;Gate*g=&gates[c->lap];if(!(earned&g->bit)&&absf(gap(g->s,c->s))<16&&absf(g->x-c->x)<(c->magnet>0?130:20)){earned|=g->bit;burst(c,0xFFC460,27);c->boost=maxf(c->boost,1.15f);say(c,sv.books[campaign].stars[stage]&g->bit?"STAR BOOST!":"GOLD STAR!");snd(109,.45f,.86f);}
}
static void fly_through(Car*c){
  for(int j=0;j<T.nHoop;j++){if(c->run.hoops[j]>>c->lap&1)continue;if(absf(c->s-c->lap*T.L-T.hoops[j].s)>7||absf(hoop_lane(j,c->lap)-c->x)>16)continue;c->run.hoops[j]|=1<<c->lap;int ch=++c->run.chain;c->run.nhoops++;burst(c,0x64FFED,12);snd(43,.5f,.79f+ch*.13f);
    if(ch==3){snd(44,.6f,1);c->boost=maxf(c->boost,1.65f);say(c,"PERFECT LINE  TURBO!");}else say(c,"FLY THROUGH  %d / 3",ch);}
}
float flight(Shot*q){
  float a=q->age,u;switch(q->id){case 6:{float k=(a-.24f)/.34f;return 7+q->dip*(3+16*maxf(0,1-k*k)+4*absf(fm_sinf(7*a)));}case 24:u=fmodp(a*2.45f+.12f,1);return 6+4*u*(1-u)*13;case 19:return 0;case 4:return 4+10*maxf(0,1-a/.51f);case 1:return 8+absf(fm_sinf(a*12))*2;case 12:return 6+3*absf(fm_sinf(a*13));case 17:return 6+fm_sinf(a*7);case 9:return 9+4*fm_sinf(a*6);case 7:return 5+9*absf(fm_sinf(a*7+q->phase));}
  u=fmodp(a*(q->id==10?2.8f:q->id==5?2.1f:1.6f)+q->phase+2,1);return 5+(q->id==2?8:15)*4*u*(1-u);
}
static void shots_step(float dt){
  for(int i=0;i<48;i++){Shot*q=&shots[i];if(!q->on)continue;int id=q->id;float pa=q->age;q->life-=dt;q->age+=dt;
    if(id==6||id==9||id==14){Car*nr=NULL;float best=1e9;for(int k=0;k<NCARS;k++){Car*c=&cars[k];if(c->done||q->seen>>k&1)continue;float d=gap(c->s,q->s);if(d>0&&d<best){best=d;nr=c;}}if(id==6)q->dip=nr?clampf((best-8)/45,0,1):1;if(nr)q->dx=clampf((nr->x-q->x)*10,-164,164);}
    if(id==19&&q->age>.42f)q->v=0;if(id==4&&q->age>.51f)q->dx=q->v=0;if(id==6)q->v=minf(335,211+q->age*345);if(id==12)q->dx=q->launch*.64f+87*fm_cosf(q->age*9+q->phase*TAU);if(id==1)q->dx=fm_sinf(q->age*6)*78;
    if(id==24&&(int)(q->age*2.45f+.12f)>(int)(pa*2.45f+.12f)&&near_driver(q->s,210))snd_at(q->s,q->x,98,.5f,1);if(id==10&&(int)(q->age*2.8f)>(int)(pa*2.8f)&&near_driver(q->s,190))snd_at(q->s,q->x,99,.5f,1);
    q->s+=q->v*dt;q->x+=q->dx*dt;if(absf(q->x)>65){q->x=clampf(q->x,-65,65);q->dx*=-1;if(id==17&&near_driver(q->s,220))snd_at(q->s,q->x,111,.3f,1+frand(.12f));}
    for(int k=0;k<NCARS;k++){Car*c=&cars[k];if(c->done||q->seen>>k&1||absf(gap(c->s,q->s))>=12||absf(c->x-q->x)>=(id==1?16:id==19?14:11))continue;
      if(id==19&&c->hop>0&&jump_h(c)>.09f){q->seen|=1u<<k;continue;}hit(c,q->owner,id==4?.86f:id==7?.34f:id==6?.72f:.58f,id);q->seen|=1u<<k;q->passes++;
      if(id==14&&q->passes==1){q->v=349;q->phase=-q->age*1.6f;}else if(id!=10){q->life=0;break;}}
    if(q->life<=0)q->on=0;}
  for(int i=0;i<4;i++){Ring*r=&rings[i];if(!r->on)continue;r->life-=dt;float R=r->radius*minf(1,(.65f-r->life)/.36f);for(int k=0;k<NCARS;k++){Car*c=&cars[k];if(r->seen>>k&1)continue;float a=gap(c->s,r->s),b=c->x-r->x;if(a*a+b*b<=(R+6)*(R+6)){r->seen|=1u<<k;hit(c,r->c,r->id==3?.55f:r->id==15?.9f:.74f,r->id);}}if(r->life<=0)r->on=0;}
}
// Tuck in behind another kart for a moment and you get pulled along
static void slipstream(Car*c,float dt){
  int in=0;c->draftCd=maxf(0,c->draftCd-dt);if(clock_>5&&c->draftCd<=0&&c->v>118&&c->boost<=0&&c->air<=0&&c->spin<=0)if(mode!=M_TT)for(int i=0;i<NCARS&&!in;i++){Car*o=&cars[i];if(o==c||o->done||o->air>0)continue;float g=gap(o->s,c->s);in=g>14&&g<82&&absf(o->x-c->x)<11;}
  c->draft=clampf(c->draft+(in?dt:-2.2f*dt),0,1);if(c->draft>=1){c->draft=0;c->draftCd=3.5f;c->boost=maxf(c->boost,1.0f);c->run.drafts++;snd(46,.5f,1.25f);say(c,"SLIPSTREAM!");fx_event(c,3);}
}
// Past the flag: everybody cruises on under the computer's control, so there is something to watch behind the results
static void roll_on(Car*c,float dt){
  c->doneT+=dt;c->boost=c->slide=c->drift=c->guard=c->sun=c->magnet=c->turbo=c->trick=c->wheel=0;c->skidding=0;c->spin=maxf(0,c->spin-dt);c->hop=maxf(0,c->hop-dt);c->air=maxf(0,c->air-dt);c->settle=maxf(0,c->settle-dt);c->wrapped=0;c->shake=0;
  float want=c->player?104:150;c->v+=clampf(want-c->v,-70*dt,60*dt);c->lane=c->player?0:c->lane;c->hold=1;c->delay=9;if(c->player)c->yaw*=1-minf(1,dt*3);drive_ai(c,dt);c->hold=0;if(c->player){c->nose=c->yaw;c->camera*=1-minf(1,dt*2);c->heading=c->velocity=wrapa(tangent(c->s)+c->yaw);}
}
int race_rank(Car*d){int r=1;if(mode==M_TT)return 1;for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(c==d)continue;if(d->done?(c->done&&c->finishTime<d->finishTime):(c->done||c->s>d->s||(c->s==d->s&&c<d)))r++;}return r;}
// Secret rocket start: press and hold A while the "2" is showing. The sooner after it appears, the longer the boost.
// Holding A from earlier, or pressing it later, is an ordinary start.
static void rev_up(void){for(int p=0;p<humans();p++){Car*c=&cars[p];int a=pads_[p].a;if(a&&!c->revd)c->rev=count_;if(!a)c->rev=0;c->revd=a;}}
static void rocket(void){for(int p=0;p<humans();p++){Car*c=&cars[p];if(c->rev<=1||c->rev>2.05f)continue;int full=c->rev>1.5f;c->boost=full?1.6f:.8f;c->v=full?90:50;burst(c,0x66E9FF,full?26:12);snd(full?44:45,.55f,1);snd(46,.5f,full?1:1.2f);say(c,full?"ROCKET START!":"GOOD START!");}}
void race_update(float dt){
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(c->player){c->run.noticeLeft-=dt;c->run.flash=maxf(0,c->run.flash-dt);c->cheer=maxf(0,c->cheer-dt);}}
  if(count_>0){rev_up();int o=(int)ceilf(count_);count_=maxf(0,count_-dt);if((int)ceilf(count_)!=o){if(count_>0)snd(100,.5f,.9f);else{snd(101,.55f,.72f);snd(100,.5f,1.76f);rocket();}}return;}
  clock_+=dt;for(int i=0;i<80;i++)if(sparks[i].on){Spark*f=&sparks[i];f->s+=f->ds*dt;f->x+=f->dx*dt;f->age+=dt;if(f->age>.57f)f->on=0;}
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(c->done){if(mode==M_TT&&i)continue;roll_on(c,dt);continue;}if(mode==M_TT&&i){tt_play(c,dt);continue;}float prev=c->s;
#define DEC(f) c->f=maxf(0,c->f-dt)
    DEC(deflect);DEC(throwT);DEC(sun);DEC(turbo);DEC(guard);DEC(magnet);DEC(boost);DEC(immune);DEC(spin);DEC(skill);DEC(wrapped);DEC(delay);DEC(pad);
    int human=c->player,assist=c->skill>0&&(c->id==0||c->id==11);Pad*in=human?&pads_[human-1]:NULL;int brake=human&&in->brake,gas=!human||assist||in->gas>.05f;int off=absf(c->x)>61;
    if(human&&in->item){in->item=0;use(c);}if(human&&in->reset){in->reset=0;reset_road(c);}
    speed_step(c,dt,human,assist,brake,gas,off);if(!human)drive_ai(c,dt);else drive(c,dt,in,brake,off);
    if(c->knock){c->x+=c->knock*dt;if(absf(c->x)>81){c->x=clampf(c->x,-81,81);c->knock*=-.8f;}c->knock*=fm_expf(-3.6f*dt);if(absf(c->knock)<4)c->knock=0;}
    if(human&&off&&c->air<=0)c->run.off+=dt;
    if(human)slipstream(c,dt);c->shake=maxf(0,c->shake-dt*(c->shake+.6f)*2.6f);
    show_step(c,dt,prev);challenge(c);if(human)fly_through(c);c->settle=maxf(0,c->settle-dt);if(c->air>0&&c->air<=dt){c->settle=.29f;fx_event(c,2);if(!human&&c->tricked&&sv.pace)c->boost=maxf(c->boost,sv.pace>1?1.2f:.85f);if(human){snd(60,.6f,.95f);c->shake=maxf(c->shake,.38f);if(c->tricked&&c->trick<=0){c->boost=maxf(c->boost,1.15f);c->run.tricks++;snd(45,.5f,1.3f);say(c,"TRICK BOOST!");fx_event(c,3);}}c->tricked=0;c->trick=0;}DEC(air);
    for(int k=0;k<T.nRamp;k++){SX*r=&T.ramps[k];if(c->air<=0&&absf(gap(r->s,c->s))<6&&absf(c->x-r->x)<20&&c->v>90){c->air=AIRT;c->boost=maxf(c->boost,1.3f);if(!human&&irand(5)<(sv.pace>1?4:sv.pace?3:2)){c->trick=c->trickLen=.55f;c->trickDir=irand(2)?1:-1;c->tricked=1;}if(human){snd(129,.55f,1.1f);if(!sv.quiet&&c->run.tricks<2)say(c,"TAP R  TRICK!");}}}
    if(human)for(int k=0;k<T.nCoin;k++)if(!(c->run.coins>>k&1)){float d=absf(gap(T.coins[k].s,c->s)),pull=c->magnet>0?clampf(1-d/130,0,1):0;float*pl=&c->run.pull[k];if(pull>0||*pl>0){*pl=pull<=0&&*pl<.001f?0:follow(*pl,pull,19,dt);}if(d>=10||(c->magnet<=0&&absf(T.coins[k].x-c->x)>=14))continue;c->run.coins|=1ull<<k;bank_coins(c,1);}
    if(c->pad<=0)for(int k=0;k<T.nPad;k++)if(absf(gap(T.pads[k].s,c->s))<14&&absf(c->x-T.pads[k].x)<17){c->boost=maxf(c->boost,1.05f);c->pad=1;fx_event(c,3);if(human){c->shake=maxf(c->shake,.2f);static const uint8_t ps[3]={20,45,46};snd(ps[irand(3)],.6f,.95f+frand(.1f));}}
    if((!c->hold||(human&&ck(CK_ENDLESS)))&&c->spin<=0)for(int k=0;k<T.nBox;k++){Box*b=&boxes[k];if(absf(gap(b->s,c->s))<10&&absf(b->x-c->x)<17&&can_collect(b,c,c->lap)){b->passed|=1u<<i;if(!human&&frand(1)<(story?.83f-stage*.031f:.43f))continue;int bit=1<<c->lap;rowTaken[b->row][c->player]|=bit;b->taken|=bit;roll(c);burst(c,HUES[c->item],15);c->hold=1;c->delay=1.2f+frand(2.5f);if(human){snd(irand(2)?61:62,.55f,.95f+frand(.1f));c->rollT=ROLLT;}break;}}
    if(c->rollT>0){float o=c->rollT;c->rollT=maxf(0,c->rollT-dt);if((int)(o*11)!=(int)(c->rollT*11))snd(107,.22f,1.25f+.5f*(1-c->rollT/ROLLT));if(c->rollT<=0){snd(109,.34f,1.1f);say(c,"%s",POWERS[c->item>=0?c->item:c->id][split<3]);}}
    if(c->s>=(c->lap+1)*T.L){float cr=clock_-dt*clampf((c->s-(c->lap+1)*T.L)/maxf(1e-5f,c->s-prev),0,1);c->lap++;for(int k=0;k<T.nBox;k++)boxes[k].passed&=~(1u<<i);
      if(story&&featured(c)&&c->lap<3&&(!c->hold||stage==14)){c->item=c->id;c->hold=1;c->charges=1;c->delay=stage==14?1.55f:2.4f;if(stage==14)say(me1,c->id==1?"Harry: Bin day!":"Lu: Going long!");}
      if(human){c->run.chain=0;c->run.laps[c->lap-1]=cr;if(c->lap<3){if(c->lap==2){if(split)say(c,"FINAL LAP");}else if(story)say(c,"%s: %s",NAMES[rival->id],CH[campaign][stage].radio);else say(c,"LAP 2");snd(105,.45f,c->lap==1?.84f:1.09f);if(c->lap==2)snd(63,.45f,1.13f);}}
      if(c->lap==3){c->done=1;c->finishTime=cr;finish[nFinish++]=c;if(c->player){snd(106,.5f,1);c->shake=0;}}}
  }
  int left=0;for(int p=0;p<humans();p++)left|=!cars[p].done;
  if(!left){if(finT<=0){finishPlace=8;for(int p=0;p<humans();p++){int k=race_rank(&cars[p]);if(k<finishPlace)finishPlace=k;}/* best placed player */extern void race_fanfare(void);race_fanfare();}
    finT+=dt;if(finT>=FIN_LEN){for(int i=0;i<nFinish;i++)for(int j=i+1;j<nFinish;j++)if(finish[j]->finishTime<finish[i]->finishTime){Car*t=finish[i];finish[i]=finish[j];finish[j]=t;}raceOver=1;return;}}
  if(mode!=M_TT)for(int i=0;i<NCARS;i++)for(int j=i+1;j<NCARS;j++){Car*a=&cars[i],*b=&cars[j];if(a->done||b->done||a->air>0||b->air>0||a->spin>0||b->spin>0||absf(a->x-b->x)>13)continue;float g=absf(gap(a->s,b->s));if(g>12||(a->id==13&&a->skill>0)||(b->id==13&&b->skill>0))continue;
    float ov=12.8f-absf(a->x-b->x);if(ov<=0)continue;float sg=signf(a->x-b->x);if(!sg)sg=1;float push=minf(22*dt,ov*.5f*(1-fm_expf(-10*dt)))*(1-(g/12)*(g/12))*sg,sh=a->player&&!b->player?.32f:.5f;a->x=clampf(a->x+push*2*sh,-81,81);b->x=clampf(b->x-push*2*(1-sh),-81,81);
    if(ck(CK_RUBBER)&&ov>.6f&&clock_>a->knockT&&clock_>b->knockT){float f=170+absf(a->v-b->v)*.6f;Car*fr=gap(a->s,b->s)>0?a:b;a->knock=sg*f;b->knock=-sg*f;a->hop=b->hop=HOPT;a->knockT=b->knockT=clock_+.45f;fr->boost=maxf(fr->boost,.45f);if(a->player||b->player){Car*p=a->player?a:b;burst(p,0xFF7BD0,14);snd(129,.5f,1.5f);say(p,"BOING!");if(a->player&&b->player)say(b,"BOING!");}}
    if(a->player&&ov>2&&g<9&&clock_>b->brushUntil&&clock_>lastBump+.55f){lastBump=clock_;snd(48,.35f,1);burst(a,0xFFE08A,7);a->shake=maxf(a->shake,.22f);}b->brushUntil=clock_+.65f;}
  shots_step(dt);if(mode==M_TT)tt_step(dt);replay_rec();
}
