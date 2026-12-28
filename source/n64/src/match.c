#include "lk.h"
// Adelaide Oval: one set shot for each brother's debut, five plays for Bessica's AFLW exhibition.
typedef struct {int id;float x,wind,speed,power,range;const char*label;} Play;
static const Play PL[5]={{16,92,0,1.45f,.72f,.17f,"Opening kick"},{6,70,0,1.48f,0,0,"Lu on the run"},{16,58,18,1.87f,.78f,.14f,"From the pocket"},{1,98,-8,1.22f,0,0,"Harry sneaks inside"},{16,78,-23,2.1f,.76f,.12f,"After the siren"}};
static struct{int round,rounds,phase,defend,manual,score[2],goals[2],beh[2],bonus,rang,kicked,scored,mark,spoil,pts,clean;Play p;float t,aim,range,line,end,endY,arc,bend,dur,contact,jump,power,ck;BB*k[3],*f[3];}m;
enum{P_READY,P_AIM,P_POWER,P_FLY,P_RES};
extern int menu_a(void),menu_b(void);
#define GX 21.0f
#define BX 61.0f
#define GY 137.0f
static int row(int id){return id==6?0:id==1?1:2;}
static void next(void){m.p=campaign==2?PL[m.round]:(Play){pick,86,0,1.45f,.72f,.17f,campaign?"Harry's first senior goal":"Lu's first AFL goal"};m.defend=m.p.id!=16&&campaign==2;m.phase=m.defend?P_READY:P_AIM;m.t=0;m.aim=0;m.manual=0;m.rang=m.kicked=m.scored=m.mark=m.spoil=m.clean=0;m.jump=-1;m.range=m.p.range+(m.bonus?.07f:0);m.line=(m.round==1?1:-1)*(4+frand(10));if(m.round==m.rounds-1)snd(24,.6f,1);else if(!m.round)snd(73,.5f,1);}
void match_begin(void){BB*a[3],*b[3];memcpy(a,m.k,sizeof a);memcpy(b,m.f,sizeof b);memset(&m,0,sizeof m);memcpy(m.k,a,sizeof a);memcpy(m.f,b,sizeof b);for(int i=0;i<3;i++){if(!m.k[i])m.k[i]=bb_load("kicker%d",i);if(!m.f[i])m.f[i]=bb_load("field%d",i);}m.rounds=campaign==2?5:1;next();}
static void kick(void){
  float pw=m.defend?.74f:m.power,er=m.defend?0:pw-m.p.power,ex=signf(er)*maxf(0,absf(er)-m.range);m.clean=!m.defend&&absf(er)<.047f;m.end=m.defend?m.line:m.aim+m.p.wind+ex*74;float d=absf(m.end);int block=!m.defend&&ex<-.08f&&d<33;
  m.pts=block||d>=BX?0:d<GX-1.5f?6:1;m.dur=m.defend?m.p.speed:1.18f+.21f*(1-pw);m.contact=.48f+m.dur*.795f;m.endY=m.defend?84:block?118:78-pw*10;m.bend=m.defend?(m.round==3?14:-9):-m.p.wind*.38f;m.arc=m.defend?36:block?20:36+pw*8;m.bonus=0;m.phase=P_FLY;m.t=0;
}
static void sprite1(BB*b,int f,float x,float y,float h,int flip){bb_mode(RGB(0));rdpq_mode_zbuf(false,false);Inst i={f,flip,x,y,h,0,0};bb_draw(b,&i,1);}
static void post(float x,float h){ui_mode();rectc(x-1.5f,GY-h,4,h,RGBA32(10,18,44,255));rectc(x-1,GY-h,2.5f,h,RGB(0xffffff));rectc(x-2,GY-13,5,13,RGB(0xf6474f));rectc(x-2,GY-12,5,2,RGB(0xffffff));}
void match_frame(float dt){
  m.t+=dt;int a=menu_a();pic("hill",0,0,1,1);joypad_inputs_t in=joypad_get_inputs(0);
  post(160-BX,46);post(160+BX,46);post(160-GX,74);post(160+GX,74);float sx=160+(m.p.x-80)*.9f;
  if(m.phase==P_AIM){if(absf(in.stick_x)>12||in.btn.d_left||in.btn.d_right){m.manual=1;m.aim+=(in.btn.d_left?-1:in.btn.d_right?1:in.stick_x/70.f)*70*dt;}else if(!m.manual)m.aim=52*fm_sinf(m.t*m.p.speed);m.aim=clampf(m.aim,-70,70);if(a){m.phase=P_POWER;m.t=0;snd(108,.4f,1.16f);a=0;}}
  if(m.phase==P_POWER){float u=fmodp(m.t*(.88f+m.round*.061f),2);m.power=1-absf(1-u);if(a&&m.t>.12f){kick();a=0;}}
  if(m.phase==P_READY&&a&&m.t>.3f){kick();a=0;}
  if(m.phase==P_AIM||m.phase==P_POWER){float tx=160+m.aim+m.p.wind;glow2d(tx,92,15,15,RGBA32(255,210,70,190));ico(icoPunt,0,tx,92,14);if(m.p.wind)txt(F_S,C_CYAN,1,160,52,"WIND  %s  %d",m.p.wind<0?"<<":">>",(int)absf(m.p.wind));}
  int f=0;if(m.phase==P_FLY||m.phase==P_RES){float u=m.phase==P_RES?9:m.t;f=u<.28f?1:u<.95f?2:m.pts==6?3:0;}
  // a defender or an opponent waits on the goal line
  if(m.defend||campaign==2){int dj=m.jump>=0&&m.phase!=P_READY;float u=m.phase==P_FLY?m.t:0,jy=dj?maxf(0,fm_sinf(clampf((u-m.jump)/.55f,0,1)*PI_))*22:0;int fr=m.phase==P_RES?0:dj?3:m.phase==P_FLY?1:0;sprite1(m.f[m.defend?2:m.round==2?1:0],fr,160+(m.defend?m.line*.6f:m.p.x>80?-30:32),GY+22-jy,m.defend?62:44,0);}
  sprite1(m.k[row(m.p.id)],f,sx,226,104,0);
  if(m.phase==P_FLY){
    if(m.t>=.48f&&!m.kicked){m.kicked=1;snd(irand(2)?84:85,.8f,1);snd(m.clean?88:87,.6f,1);}
    if(m.defend&&a&&m.jump<0&&m.t>.32f&&m.t<m.contact){m.jump=m.t;snd(60,.5f,1.2f);float d=m.t-(m.contact-.265f);m.mark=absf(d)<.085f;m.spoil=absf(d)<.21f;if(m.spoil)m.pts=0;}
    float u=clampf((m.t-.48f)/m.dur,0,1);if(m.spoil&&u>.795f)u=.795f;float bx=m.t<.48f?sx+6:sx+(160+m.end-sx)*u+m.bend*4*u*(1-u),by=m.t<.48f?190+m.t*10:192+(m.endY-192)*u-m.arc*4*u*(1-u),sz=maxf(7,26*(1-u*.72f));
    glow2d(bx,by,sz*.8f,sz*.8f,RGBA32(255,200,60,120));ico(icoPunt,(int)(m.t*22)&7,bx,by,sz);
    if(m.defend){float r=maxf(0,m.contact-.265f-m.t);ui_mode();float R=12+r*46;for(int i=0;i<20;i++){float an=i*TAU/20;rectc(160+m.line*.6f+fm_cosf(an)*R-1,102+fm_sinf(an)*R-1,3,3,r<.09f?RGB(0x74f5a6):RGB(0x7cebff));rectc(160+m.line*.6f+fm_cosf(an)*12-1,102+fm_sinf(an)*12-1,2,2,RGB(0xffc94d));}}
    if(m.t>.48f+m.dur*(m.spoil?.8f:1)&&!m.scored){m.scored=1;if(m.spoil)snd(m.mark?90:91,.8f,1);if(!m.spoil&&absf(absf(m.end)-GX)<1.5f)snd(92,.7f,1);int s=m.defend;m.score[s]+=m.pts;if(m.pts==6)m.goals[s]++;if(m.pts==1)m.beh[s]++;if(m.mark)m.bonus=1;snd(m.pts==6?(s?63:96):m.spoil?97:95,.7f,1);m.phase=P_RES;m.t=0;}
  }
  ui_mode();panel(12,12,296,22,RGBA32(12,24,56,225),RGB(0xffc94d));if(campaign==2){txt(F_M,C_GOLD,0,20,28,"LIONS  %d.%d (%d)",m.goals[0],m.beh[0],m.score[0]);txt(F_M,C_CYAN,2,300,28,"BROTHERS  %d.%d (%d)",m.goals[1],m.beh[1],m.score[1]);}else txt(F_M,C_GOLD,1,160,28,"BRISBANE  /  AFL DEBUT");
  if(m.phase!=P_RES)txt(F_S,C_WHITE,1,160,46,"%s",m.p.label);
  if(m.phase==P_READY){panel(40,160,240,30,RGBA32(12,24,56,230),RGB(0x7cebff));txt(F_T,C_WHITE,1,160,179,"A when ready. Jump with A as the rings meet!");}
  if(m.phase==P_AIM)txt(F_S,C_WHITE,1,160,232,"Steer the target with the stick.  A to lock it in.");
  if(m.phase==P_POWER){float x=100,w=120;panel(x-3,203,w+6,14,RGBA32(12,24,56,240),RGB(0x7cebff));rectc(x+w*maxf(0,m.p.power-m.range),205,w*m.range*2,10,RGB(0x2fc471));rectc(x+w*(m.p.power-.047f),205,w*.094f,10,RGB(0xffc94d));rectc(x+w*m.power-1.5f,202,3,16,RGB(0xffffff));txt(F_S,C_WHITE,1,160,232,"A in the green!");}
  if(m.phase==P_RES){const char*r=m.spoil?(m.mark?"WHAT A MARK!":"SPOILED!"):m.pts==6?"GOAL!":m.pts==1?"BEHIND":"NO SCORE";txt(F_L,m.pts==6&&!m.defend?C_GOLD:C_WHITE,1,160,72,"%s",r);if(m.clean)txt(F_S,C_CYAN,1,160,84,"Sweet spot!");int last=m.round==m.rounds-1;int retry=campaign!=2&&m.pts!=6;
    if(last&&campaign==2)txt(F_M,C_CYAN,1,160,102,m.score[0]>m.score[1]?"THE GIRLS WIN IT!":m.score[0]==m.score[1]?"IT'S A DRAW!":"THE BOYS SNEAK HOME!");if(m.pts==6&&!m.defend){ui_mode();static const uint32_t c[4]={0xffc94d,0x7cebff,0xff6a5e,0xffffff};for(int j=0;j<40;j++){float y=fmodp(j*53+m.t*(60+j%7*9),230);rectc(fmodp(j*97,320),y,3,2,RGB(c[j&3]));}}
    txt(F_S,C_WHITE,1,160,232,retry?"A Have another shot":last?"A Continue":"A Next play");if(a&&m.t>.6f){snd(108,.4f,1);if(retry)next();else if(last)go(S_CREDITS);else{m.round++;next();}}}
  if(menu_b()&&campaign==2)go(S_TOUR);
}
