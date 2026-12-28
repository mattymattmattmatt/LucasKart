#include "lk.h"
static int get_heap_free(void){heap_stats_t h;sys_get_heap_stats(&h);return h.total-h.used;}
// Time trial: alone on the circuit with three turbos and a see-through ghost. The first ghost on every circuit is a member of the family,
// driven by the computer in a tenth of a second while the screen is covered. Beat it and your own run takes its place.
typedef struct {float s;int8_t x,yaw;uint8_t air,pad;} Smp;
#define TTN 2400
#define HZ 10.f
static Smp*gh,*rec;static int nGh,nRec,who,pend;static float pendT;static int crs=-1,fast;
int ttOwn;float ttTime,ttMedal[3];
void tt_free(void){if(gh)free(gh);if(rec)free(rec);gh=rec=NULL;crs=-1;pend=0;}
void tt_step(float dt){(void)dt;Car*c=&cars[0];if(!rec||c->done||nRec>=TTN||clock_<nRec/HZ)return;rec[nRec++]=(Smp){c->s,(int)c->x,(int)clampf(chassis(c)/1.5f*40,-127,127),(int)minf(255,c->air*100),0};}
void tt_prepare(void){
  if(!gh){gh=malloc(TTN*sizeof(Smp));rec=malloc(TTN*sizeof(Smp));assertf(gh&&rec,"no memory for ghosts");}
  int kind=(ck(CK_TURBO)?1:0)|(ck(CK_MOON)?2:0)|(ck(CK_MIRROR)?4:0);
  if(crs==course&&fast==kind){if(pend){pend=0;ttTime=pendT;ttOwn=1;}nRec=0;return;}
  crs=course;fast=kind;pend=0;ttOwn=0;who=(course*5+2)%16;if(who==pick)who=(who+3)%16;nRec=0;
  uint32_t t0=TICKS_READ();simMute=1;race_start();count_=0;introT=0;while(!cars[0].done&&clock_<235){pads_[0]=(Pad){0};autopilot(&cars[0],&pads_[0],0);race_update(1/60.f);}simMute=0;ttTime=cars[0].finishTime;(void)t0;
#ifdef DEV
  debugf("GHOST course %d: %.2f s, best lap %.2f, %d samples, made in %.0f ms\n",course,ttTime,cars[0].run.laps[0],nRec,TICKS_SINCE(t0)/46875.f);
#endif
  Smp*t=gh;gh=rec;rec=t;nGh=nRec;nRec=0;pads_[0]=(Pad){0};ttMedal[0]=ttTime;ttMedal[1]=ttTime*1.05f;ttMedal[2]=ttTime*1.13f;
}
int tt_ghost(void){Car*c=&cars[1];memset(c,0,sizeof*c);c->id=ttOwn?pick:who;c->set=set_for(c->id,variant_of(c->id));c->item=c->struck=c->fruitLap=-1;c->s=gh[0].s;c->x=gh[0].x;c->run.lastCoinAt=-9;kart_pals_load(1,c->set,ttOwn?sv.paint[pick]:0);kart_preload(c->set,0);return 0;}
void tt_play(Car*c,float dt){(void)dt;float f=clock_*HZ;int i=(int)f;if(i>=nGh-1){c->done=1;c->doneT=99;c->finishTime=ttTime;return;}float u=f-i;Smp*a=&gh[i],*b=&gh[i+1];float ps=c->s;c->s=a->s+(b->s-a->s)*u;c->x=a->x+(b->x-a->x)*u;c->yaw=(a->yaw+(b->yaw-a->yaw)*u)/40.f;c->air=(a->air+(b->air-a->air)*u)*.01f;c->v=dt>0?clampf((c->s-ps)/dt,0,300):0;c->lap=clampi((int)(c->s/T.L),0,2);}
int tt_finish(void){if(cheated||cars[0].finishTime>=ttTime)return 0;Smp*t=gh;gh=rec;rec=t;nGh=nRec;nRec=0;pend=1;pendT=cars[0].finishTime;return 1;}

// ---------- replays: every kart ten times a second, then played back through the television cameras
typedef struct {float s;int8_t x,ang;uint8_t air,fl;} RS_;
#define RPN 1500
static RS_*rp;static int rpn;static Car*keep;static float kClock,kFin;
void replay_free(void){if(rp)free(rp);if(keep)free(keep);rp=NULL;keep=NULL;rpn=0;}
void replay_begin(void){rpn=0;if(attract||mode==M_TT){replay_free();return;}struct mallinfo m=mallinfo();if(!rp&&get_heap_free()>RPN*NCARS*(int)sizeof(RS_)+180000){(void)m;rp=malloc(RPN*NCARS*sizeof(RS_));}}
void replay_rec(void){
  if(!rp||rpn>=RPN||count_>0||state!=S_RACE||finT>1.6f||clock_<rpn/HZ)return;RS_*q=rp+rpn++*NCARS;
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];q[i]=(RS_){c->s,(int)c->x,(int)(wrapa(c->player?chassis(c):c->yaw*1.5f+c->slide*.3f)*40),(int)minf(255,c->air*100),(c->boost>0)|(c->drift>0)<<1|(drift_tier(c->drift)&3)<<2|(c->spin>0)<<4|(c->trick>0)<<5|(c->slide>0)<<6|(c->slide<0)<<7};}
}
int replay_ready(void){return rp&&rpn>40;}
void replay_start(void){if(!keep)keep=malloc(sizeof cars);if(!keep)return;memcpy(keep,cars,sizeof cars);kClock=clock_;kFin=finT;clock_=0;finT=0;introT=0;fx_reset();state=S_REPLAY;for(int i=0;i<NCARS;i++){Car*c=&cars[i];c->done=0;c->doneT=c->wheel=c->slide=c->camera=c->hop=c->shake=c->guard=c->sun=c->magnet=c->wrapped=c->skill=c->draft=c->settle=0;c->struck=-1;}memset(shots,0,sizeof shots);memset(rings,0,sizeof rings);memset(sparks,0,sizeof sparks);}
int replay_step(float dt){ // 0 at the end
  clock_+=dt;float f=clock_*HZ;int k=(int)f;if(k>=rpn-1)return 0;float u=f-k;RS_*a=rp+k*NCARS,*b=a+NCARS;static const float dr[4]={.4f,1.f,1.9f,2.38f};
  for(int i=0;i<NCARS;i++,a++,b++){Car*c=&cars[i];float ps=c->s,g=wrapa((b->ang-a->ang)/40.f);c->s=a->s+(b->s-a->s)*u;c->x=a->x+(b->x-a->x)*u;g=a->ang/40.f+g*u;c->v=clampf((c->s-ps)/maxf(dt,.001f),0,330);if(c->player){c->nose=g;c->yaw=0;}else c->yaw=g/1.5f;
    c->air=a->air?(a->air+(b->air-a->air)*(b->air<=a->air?u:0))*.01f:0;c->boost=a->fl&1?.2f:0;c->drift=a->fl>>1&1?dr[a->fl>>2&3]:0;c->skidding=c->drift>0&&c->air<=0;c->lap=clampi((int)floorf(c->s/T.L),0,2);
    if(a->fl>>4&1){if(c->spin<=0)c->spinTime=c->spin=.5f;c->spin=maxf(.02f,c->spin-dt);}else c->spin=0;if(a->fl>>5&1){if(c->trick<=0){c->trick=c->trickLen=.5f;c->trickDir=1;}c->trick=maxf(.01f,c->trick-dt);}else c->trick=0;}
  fx_step(dt);cine_step(dt);return 1;
}
void replay_stop(void){if(keep)memcpy(cars,keep,sizeof cars);clock_=kClock;finT=kFin;cine.on=0;fx_reset();}
void replay_card(void){extern void cut_draw(void);rdpq_set_scissor(0,0,320,240);cut_draw();letterbox(1);if(fmodp(gt,1)<.65f){ui_mode();rectc(16,30,8,8,RGB(0xff4a4a));txt(F_M,C_WHITE,0,28,40,"REPLAY");}txt(F_S,C_GOLD,2,306,39,"%s",COURSE[course][0]);txt(F_S,C_GREY,1,160,234,"A Back to the results");}
