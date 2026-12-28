#include "lk.h"
// Cheats, the old way: hold L on the title screen and tap a code, or earn each one with a challenge.
// Found cheats live on a page in Settings that stays hidden until there is something on it.
// Letters: U D L R are the D-pad, u d l r the C buttons, then A B Z.
const Cheat CHEATS[CK_N]={
 {"Big Heads","uuddLRZ","Everybody's head swells up.","Win a Quick Race."},
 {"Tiny Karts","DDdddBA","Little karts for everyone, or just the rivals.","Grab 20 coins in one race."},
 {"Moon Gravity","UUUuuAZ","Huge floaty jumps.","Fly through 6 hoops in one race."},
 {"Turbo Mode","RRrrRrA","Everything goes 30% faster.","Finish Encounter Bay in under 1:12."},
 {"Endless Items","ZAZAlrZ","Your item never runs out.","Do 10 drift boosts in one race."},
 {"Five Red Balls","AAAAALR","Every crate holds Dad's red balls.","Win a race as Dad."},
 {"Rubber Karts","LRLRlrB","Bumps send karts flying.","Win a Multiplayer race."},
 {"Night Race","DDUUBBZ","Every circuit after dark.","Win at a night circuit."},
 {"Mirror Mode","LRRLlrrl","Every circuit flipped left to right.","Finish the first story."},
 {"Ghost Rivals","ULBDRZB","See-through rivals.","Win without leaving the road."},
 {"Farts","BBDDBBZ","Something is wrong with the sound...","Finish dead last."}};
static const char ALL[]="uRdLuZAB"; // every driver, circuit, story and paint job. Enter it again to put things back
uint32_t ckOn;static uint32_t found_;int cheated;
static char buf[9];static uint8_t q[12];static int qn;static float qt;static char qmsg[40];static int qall;
static void store(void){uint32_t v=found_|(ckOn&0x7FF)<<11|(ckOn>>CK_RIVALS&1)<<22|(ckOn>>CK_ALL&1)<<23;sv.pad[0]=v;sv.pad[1]=v>>8;sv.pad[2]=v>>16;}
void cheat_init(void){uint32_t v=sv.pad[0]|sv.pad[1]<<8|sv.pad[2]<<16;found_=v&0x7FF;ckOn=(v>>11&found_)|(v>>22&1)<<CK_RIVALS|(v>>23&1)<<CK_ALL;}
int cheat_found(int i){return found_>>i&1;}
int cheats_any(void){return found_!=0;}
static void toast(int code){if(qn<ARR(q))q[qn++]=code;}
void cheat_set(int i,int on){if(on)ckOn|=1u<<i;else ckOn&=~(1u<<i);store();}
static void find(int i,int on){if(cheat_found(i))return;found_|=1u<<i;if(on)ckOn|=1u<<i;store();save_write();toast(i);}
void cheat_code(void){ // called on the title screen while L is held
  joypad_buttons_t b=joypad_get_buttons_pressed(0);char c=b.d_up?'U':b.d_down?'D':b.d_left?'L':b.d_right?'R':b.c_up?'u':b.c_down?'d':b.c_left?'l':b.c_right?'r':b.a?'A':b.b?'B':b.z?'Z':0;if(!c)return;
  memmove(buf,buf+1,7);buf[7]=c;snd(107,.4f,1.2f);
  for(int i=0;i<=CK_N;i++){const char*s=i<CK_N?CHEATS[i].code:ALL;int n=strlen(s);if(memcmp(buf+8-n,s,n))continue;memset(buf,0,8);
    if(i==CK_N){cheat_set(CK_ALL,!ck(CK_ALL));save_write();toast(ck(CK_ALL)?40:41);}
    else if(!cheat_found(i))find(i,1);else{cheat_set(i,!ck(i));save_write();toast(i+(ck(i)?16:28));}
    return;}
}
void cheat_code_reset(void){memset(buf,0,8);}
void cheat_story_check(void){if(sv.books[0].cleared>=15)find(CK_MIRROR,0);}
void cheat_race_done(void){ // challenges. Races run with a speed or item cheat don't count
#ifdef DEV
  for(int p=0;p<humans();p++){Run*r=&cars[p].run;debugf("RESULT p%d t=%.2f rank=%d coins=%d hoops=%d drifts=%d off=%.2f cheated=%d best=%.2f\n",p+1,cars[p].finishTime,race_rank(&cars[p]),r->total,r->nhoops,r->drifts,r->off,cheated,finish[0]->finishTime);}
#endif
  if(cheated||mode==M_TT)return;
  for(int p=0;p<humans();p++){Car*c=&cars[p];Run*r=&c->run;int first=race_rank(c)==1;
    if(first&&!story&&!split)find(CK_HEAD,0);
    if(r->total>=20)find(CK_TINY,0);if(r->nhoops>=6)find(CK_MOON,0);if(r->drifts>=10)find(CK_ENDLESS,0);
    if(T.id==0&&c->finishTime<72)find(CK_TURBO,0);
    if(first&&c->id==2)find(CK_BALLS,0);if(first&&split)find(CK_RUBBER,0);
    if(first&&(T.id==9||T.id==11||T.id==14))find(CK_NIGHT,0);
    if(first&&r->off<=0)find(CK_GHOST,0);if(race_rank(c)==NCARS)find(CK_FARTS,0);}
}
void cheat_toast(float dt){ // one message at a time, over any menu
  if(qt<=0){if(!qn)return;int k=q[0];memmove(q,q+1,--qn);qt=2.8f;qall=k>=40;
    if(k>=40)strcpy(qmsg,k==40?"EVERYTHING UNLOCKED!":"EVERYTHING BACK TO NORMAL");
    else{int i=k<16?k:k<28?k-16:k-28,o=0;char n[20];for(;CHEATS[i].name[o];o++)n[o]=CHEATS[i].name[o]>='a'&&CHEATS[i].name[o]<='z'?CHEATS[i].name[o]-32:CHEATS[i].name[o];n[o]=0;snprintf(qmsg,40,"%s %s",n,k<16?"UNLOCKED!":k<28?"ON":"OFF");}
    snd(44,.55f,1);snd(109,.45f,1.2f);if(k==CK_FARTS||k==CK_FARTS+16)fart();}
  qt-=dt;float y=qt>2.6f?-30+(2.8f-qt)*190:qt<.2f?8-(.2f-qt)*190:8;rdpq_set_scissor(0,0,320,240);
  panel(48,y,224,31,RGBA32(20,16,54,250),RGB(0xffc94d));txt(F_M,C_GOLD,1,160,y+15,"%s",qmsg);txt(F_S,C_CYAN,1,160,y+26,qall?"Enter it again to change back":"Settings has a Cheats page");
}
