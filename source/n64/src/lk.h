// LucasKart 64 - native Nintendo 64 port of LucasKart 2.7
#pragma once
#include <libdragon.h>
#include <t3d/t3d.h>
#include <t3d/t3dmath.h>
#include <fmath.h>
#include <math.h>
#include <string.h>
#include <stdlib.h>
#include <stdio.h>
#include <malloc.h>
#include <stdarg.h>
#define TAU 6.2831853f
#define PI_ 3.14159265f
#define RS 8.0f            /* vertex units per world unit */
#define ARR(a) (int)(sizeof(a)/sizeof((a)[0]))
static inline float clampf(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline int   clampi(int x,int a,int b){return x<a?a:x>b?b:x;}
static inline float absf(float x){return fabsf(x);}
static inline float maxf(float a,float b){return a>b?a:b;}
static inline float minf(float a,float b){return a<b?a:b;}
static inline float signf(float a){return a>0?1:a<0?-1:0;}
static inline int   imod(int a,int n){a%=n;return a<0?a+n:a;}
static inline float fmodp(float a,float n){a-=n*(int)(a/n);return a<0?a+n:a;}
static inline float wrapa(float a){while(a>PI_)a-=TAU;while(a<-PI_)a+=TAU;return a;}
float frand(float n); int irand(int n);

// ---------- assets
typedef struct __attribute__((packed,aligned(8))) { uint16_t w,h,frames,ch; float x0,x1,y0,y1; uint8_t pad[8]; uint16_t pal[256]; uint8_t px[]; } BB;
typedef struct __attribute__((packed,aligned(8))) { uint16_t w,h; uint8_t pad[12]; uint16_t pal[256]; uint8_t px[]; } CI8;
void *load_file(const char *fmt,...);
BB   *bb_load(const char *fmt,...);
static inline int bb_stride(const BB*b){int n=b->w*b->h;return (n+15)&~15;}
typedef struct { int16_t frame,flip; float sx,sy,k; uint16_t z; uint8_t haze; } Inst;   // k = pixels per world unit
void bb_mode(color_t haze);
void bb_begin(const BB*b);
void bb_draw(const BB*b,const Inst*list,int n);
void ico(const BB*b,int frame,float x,float y,float size);          // 2D centred icon
void face(int set,int blink,float x,float y,float size);            // portrait, bottom centre
void pic(const char*name,float x,float y,float sx,float sy);
void pics_free(void);
BB  *face_bb(int set); void faces_free(void);

// ---------- karts
#define KART_SETS 26
int  set_for(int id,int variant);
void kart_pals_load(int slot,int set,int finish);
void kart_sprite(int slot,int set,int frame,float x,float y,float kx,float ky,int z,int haze); // anchor = tyre contact
void kart_cache_init(void); void kart_cache_frame(void);
static inline int yaw_view(float yaw){return imod((int)floorf(yaw*48/TAU+.5f),48);}

// ---------- ui
enum {F_S=1,F_T,F_M,F_L};
enum {C_WHITE,C_GOLD,C_CYAN,C_RED,C_NAVY,C_GREEN,C_GREY,C_PINK};
void ui_init(void);
void ui_mode(void);
void rectc(float x,float y,float w,float h,color_t c);
void panel(float x,float y,float w,float h,color_t c,color_t b);
void txt(int font,int col,int align,float x,float y,const char*fmt,...) __attribute__((format(printf,6,7)));
void para(int font,int col,float x,float y,int w,int chars,const char*s);
void spr(sprite_t*s,float x,float y,float sx,float sy);
void glow2d(float x,float y,float w,float h,color_t c);
void fmt_time(char*o,float s);
extern sprite_t *spLogo,*spLogoS,*spBtn[3],*spLight[4],*spGlow,*spShadow,*spPuff,*spCover[2][2],*spCover16;
extern BB *icons[26],*icoCoin,*icoPunt,*icoPunr,*icoDisc;
void icon_item(int id,float x,float y,float size,float t);
#define RGB(h) RGBA32(((h)>>16)&255,((h)>>8)&255,(h)&255,255)
#define RGA(h,a) RGBA32(((h)>>16)&255,((h)>>8)&255,(h)&255,a)

// ---------- track
typedef struct {float s,x;} SX;
typedef struct {float x,y,a,h,sl;} PathPt;
typedef struct {float s,side;int32_t type,j;} Show;
typedef struct {float x,y,z,h;int16_t kind,flip;} Scen;   // y = ground height, z = world y
enum {SH_FRAME,SH_SIDE,SH_TARGET,SH_JET,SH_TRAM,SH_WHEEL};
typedef struct {
  int id; float L,ds,cl,step,org,laneW,skyoff; int nP,nR,night,horizon,N,water,dark,mir; color_t fog,top;
  int nRamp,nPad,nCoin,nHoop,nSpan,nShow,nZone,nBox,nScen,nKind;
  PathPt*path; SX*ramps,*pads,*coins,*hoops,*spans,*zones,*boxes; Show*shows; Scen*scen; int16_t(*sxz)[2]; char(*kinds)[12];
  void*raw,*road,*terr; CI8*sky,*stadium; T3DVertPacked*roadV,*terrV,*wallV; T3DVec3*roadC;
  BB*kbb[20],*sTarget,*sSide,*sJet,*sTram,*sWheel,*sFrame,*sSpan,*gantry,*hoop,*crate; int kfirst[21];
  T3DVertPacked*archV,*propV; int nArch; struct{int which;float x,y,z;}arch[40];
  rspq_block_t**bRoad,**bTerr; uint8_t*map;
} Track;
extern Track T;
void track_load(int course); void track_free(void);
typedef struct {float x,y,a,h;} Pos;
Pos  pos_at(float s,float x);
float tangent(float s);
static inline float gap(float a,float b){float d=a-b,L=T.L;while(d>L*.5f)d-=L;while(d<-L*.5f)d+=L;return d;}

// ---------- race
#define NCARS 8
typedef struct { int total; float lastCoinAt; uint32_t paid; int chain; uint64_t coins; uint8_t hoops[3]; float pull[32]; float laps[3]; float off;int drifts,nhoops,tricks,drafts; char notice[48]; float noticeLeft,flash; } Run;
typedef struct Car { int id,player,set; float s,x,v,yaw,top,air,lane,throwT,sun,turbo; int hold,item,charges; float magnet,guard,boost,spin,spinTime,immune,skill,drift,wrapped,delay,pad; int lap,done; float finishTime; float rev; int revd; float knock,knockT;
  float nose,camera,wheel,slide,hop,heading,velocity,steerTime,settle,deflect,rail,cheer; int shifted,skidding,struck,fruitLap,fruit; uint32_t line; float brushUntil; Run run;
  float doneT,draft,trick,trickLen,shake,ex,ey,puffT,rankT,honkT,rollT,draftCd; int tricked,trickDir,tier,rank,skidOn,shiftedAir; } Car; int drift_tier(float d);
typedef struct { int id; Car*owner; float s,x,v,dx,launch,phase,life,age,dip; uint32_t seen; int on,passes; } Shot;
typedef struct { Car*c; int id,on; float life,radius,s,x; uint32_t seen; } Ring;
typedef struct { float s,x,ds,dx,up,age; uint32_t col; uint8_t on,coin; int8_t ic; } Spark;
typedef struct { float s,x; int row; uint8_t taken; uint32_t passed; } Box;
extern Car cars[NCARS]; extern Shot shots[48]; extern Ring rings[4]; extern Spark sparks[80]; extern Box boxes[12]; extern uint8_t rowTaken[4][5];
extern float clock_,count_,gt; extern int raceOver,finishPlace; extern Car*finish[NCARS]; extern int nFinish;
typedef struct { float x,gas; int brake,drift,item,reset,a,y,back; } Pad;   // a = A button held, back = looking behind
extern Pad pads_[4];
void race_start(void); void race_update(float dt); void autopilot(Car*c,Pad*q,int seat);
// ---------- presentation (cine.c): fly-by before a race, the lap after the flag, particles and tyre marks
extern float introT,introLen,finT; extern int attract; extern float uiX,uiY;
typedef struct {int on;float x,y,z,a,p,fov,s;} Cine; extern Cine cine;
#define INTRO_FULL 7.4f
#define INTRO_SHORT 2.4f
#define FIN_LEN (split?3.0f:5.2f)
void cine_begin(int full); void cine_step(float dt); float cine_orbit(Car*c,float*ang); void cine_card(void); void finish_card(Car*me,int vx,int vy,int vw,int vh); void letterbox(float k);
void fx_reset(void); void fx_step(float dt); void fx_puff(float x,float h,float y,float vx,float vh,float vy,float life,float size,float grow,uint32_t col,int a); void fx_event(Car*c,int kind); void skid_draw(void);
typedef struct {float x,y,h,vx,vy,vh,age,life,size,grow;uint32_t col;uint8_t on,a;} Puff;
#define NPUFF 72
extern Puff puffs[NPUFF];
static inline float ease(float t){t=clampf(t,0,1);return t*t*(3-2*t);}
static inline float easeout(float t){t=1-clampf(t,0,1);return 1-t*t*t;}
static inline float easeback(float t){t=clampf(t,0,1)-1;return 1+t*t*(2.4f*t+1.4f);}
int  race_rank(Car*c); int can_collect(Box*b,Car*c,int lap); float jump_h(Car*c); float show_lane(Show*o,int l); float hoop_lane(int j,int lap); int visible_lap(Car*me,float s);
float flight(Shot*q); float cam_angle(Car*c); float chassis(Car*c); int featured(Car*c);
int  coin_limit(void); float coin_mult(Car*c);
typedef struct {float s,x;int bit;} Gate; extern Gate gates[3]; extern int earned; extern Car*rival,*rival2;

// ---------- render
void kart_preload(int set,int rear); void render_init(void); void render_world(Car*me,int vx,int vy,int vw,int vh); void hud(Car*me,int vx,int vy,int vw,int vh); void hud_shared(float dt); void minis_build(void);
extern float clipL,clipR,clipT,clipB;
extern int gfx_tris;

// ---------- sound
void snd_init(void); void snd(int id,float vol,float rate); void snd_at(float s,float x,int id,float vol,float rate); void horn(int seat); void music(int id); void snd_frame(float dt); void snd_engine(int racing); void snd_loops_off(void);
void race_songs(void); int race_song(void); void next_song(void); const char*song_name(int id); int scene_song(int st);
extern float musicDuck;

// ---------- save / story
typedef struct __attribute__((packed)) { uint8_t cleared,finish; uint8_t stars[15]; uint16_t times[15]; } Book;
typedef struct __attribute__((packed)) { uint32_t magic; uint8_t music,fx,pace,radar,stick,auto_,fps,pal60; Book books[3]; uint16_t best[16]; uint8_t paint[18]; uint8_t rumble,celebrated,quiet; uint8_t pad[3]; } Save;   // pad: cheats, see cheat.c
extern Save sv; void save_init(void); void save_write(void); void save_reset_story(void);
int unlocked(void); int roster_size(void); int circuit_count(void); int star_count(int b); int full_cup(void);
// split = 0 for one driver, otherwise the number of human players (2 to 4). seatPort: which controller drives for P1..P4
extern int campaign,stage,story,course,picks[4],seatPort[4],split,won,newParts;
#define pick picks[0]
static inline int humans(void){return split?split:1;}
extern const uint32_t PCOL[4]; extern const uint8_t PTXT[4]; extern int variant_of(int id);
int bess_age(void);
// ---------- Grand Prix, time trial (menu_more.h, trial.c)
#define NCOURSE 17   /* 0-14 the circuits, 15 Backyard, 16 Southern Lights */
#define NCUP 5
enum {M_QUICK,M_GP,M_TT}; extern int mode;
extern const char*const CUP[NCUP][2]; extern const uint8_t CUPC[NCUP][3]; extern int gpCup,gpRace,gpPts[NCARS],gpId[NCARS]; extern float gpTop[NCARS];
int trophy_get(int cup); void trophy_set(int cup,int metal); int aurora_open(void); int course_ok(int c); float best_get(int c); int best_set(int c,float t);
extern int simMute,ttOwn; extern float ttTime,ttMedal[3]; void tt_prepare(void); void tt_step(float dt); void tt_play(Car*c,float dt); int tt_finish(void); void tt_free(void); int tt_ghost(void);
void replay_begin(void); void replay_rec(void); int replay_ready(void); void replay_start(void); int replay_step(float dt); void replay_stop(void); void replay_free(void); void replay_card(void);
// ---------- cheats (cheat.c)
enum {CK_HEAD,CK_TINY,CK_MOON,CK_TURBO,CK_ENDLESS,CK_BALLS,CK_RUBBER,CK_NIGHT,CK_MIRROR,CK_GHOST,CK_FARTS,CK_N,CK_RIVALS=CK_N,CK_ALL};
#define CK_GAME (1u<<CK_MOON|1u<<CK_TURBO|1u<<CK_ENDLESS|1u<<CK_BALLS|1u<<CK_RUBBER)   /* these change the race itself, so nothing is saved */
typedef struct {const char*name,*code,*what,*how;} Cheat; extern const Cheat CHEATS[CK_N];
extern uint32_t ckOn; extern int cheated; static inline int ck(int i){return ckOn>>i&1;}
static inline float kart_k(Car*c){return ck(CK_TINY)&&(!ck(CK_RIVALS)||!c->player)?.55f:1;}
void cheat_init(void);int cheat_found(int i);int cheats_any(void);void cheat_set(int i,int on);void cheat_code(void);void cheat_code_reset(void);void cheat_story_check(void);void cheat_race_done(void);void cheat_toast(float dt);void fart(void);
const char* const* dummy_(void);

// ---------- tables (generated)
extern const char*const NAMES[18]; extern const uint32_t PAINT[18]; extern const uint32_t HUES[25];
extern const char*const POWERS[25][2]; extern const char*const COURSE[NCOURSE][5]; extern const uint32_t COURSE_COL[NCOURSE]; extern const char*const SECTORS[NCOURSE][6];
typedef struct { uint8_t course,rival; const char*title; const char*line[4]; const char*win,*lose,*radio; } Chapter;
extern const Chapter CH[3][15]; extern const char*const TOURN[3]; extern const uint8_t DRV[3]; extern const char*const FINISH[8]; extern const uint8_t FCOST[8]; extern const uint32_t FCOL[8][2];
extern const int8_t ROUTE[NCOURSE][64][2]; extern const float LANEW[NCOURSE]; extern const int8_t LANDMARK[NCOURSE][3][2]; extern const float HOOPL[NCOURSE][3];
typedef enum {S_HOME,S_FAMILY,S_TOUR,S_BRIEF,S_DRIVERS,S_COURSES,S_VERSUS,S_RACE,S_PAUSE,S_END,S_RESULT,S_OPTIONS,S_CREDITS,S_WELCOME,S_HELP,S_RESET,S_MATCH,S_PAINT,S_BONUS,S_CHEATS,S_MODE,S_ARENAS,S_BATTLE,S_BPAUSE,S_BEND,S_CUPS,S_STAND,S_PODIUM,S_BOOT,S_REPLAY,S_ROOM} State;
extern State state;
void go(State s); void menu_frame(float dt); void menu_overlay(float dt); void menu_init(void); void race_begin(void); void match_begin(void); void match_frame(float dt);

// ---------- battle mode: arena.c (world), battle.c (rules and driving), battle_view.h (drawing, part of render.c)
#define NARENA 4
#define BNT 24
#define BNG 97
#define BOUT 80        /* larger tiles beyond the walls */
#define NFACE 460
#define BORG (-256.0f)
#define BSTEP 6.5f        /* the tallest edge a kart rolls straight over */
typedef struct {float x0,y0,x1,y1,zb,zu,ta,tb;uint8_t axis,mt,ms,fit;uint32_t tint;} Shape;   // block or wedge. zu = underside when you can drive beneath it
typedef struct {float ax,ay,bx,by,ga,gb,ta,tb;uint8_t face,top,pad[2];} BWall;
typedef struct {float x,h,y,size;int16_t kind,flip;float rad;} BScen;
typedef struct {int16_t x,y,s,p;} WQuad;
typedef struct {float cx,cy,cz,r,nx,ny,nz;int16_t mat,shape,v,n;} Face;   // one textured rectangle of a wall or block, sorted by texture
typedef struct {
  void*raw,*mat;uint8_t*til[17];int id,indoor,nShape,nWall,nMesh,nScen,nKind,nBox,nWq,nFace,nMat;float water,bx0,by0,bx1,by1,br;uint32_t farc[4];
  int16_t*h;uint8_t*lev,*surf;Shape*sh;BWall*wall;BScen*sc;char(*kinds)[12];float(*box)[3],(*spawn)[3];WQuad*wq;uint16_t*mpal;uint8_t*mpx;
  T3DVertPacked*gv,*fv,*cv,*mv,*wv,*sv;Face*face;BB*kbb[20];int kfirst[21];uint32_t*dl;uint8_t*wave;color_t mean;int16_t tc[256+BOUT][2];uint8_t tl[256+BOUT];uint16_t go[256+BOUT];
} Arena;
extern Arena A;
void arena_load(int id);void arena_free(void);
float arena_ground(float x,float y);
float arena_support(float x,float y,float z,float*gx,float*gy);           // surface a kart at height z rests on, and its slope
int  arena_push(float*x,float*y,float z,float r,float*nx,float*ny);       // moves a circle out of walls; 1 if it touched, with the wall direction
int  arena_surf(float x,float y);                                         // 0 firm 1 sand 2 water 3 ice 4 snow
float shape_top(Shape*q,float x,float y);
enum {BI_BALL,BI_FOOTY,BI_SOAP,BI_CHOC,BI_CAN,BI_SHOE,BI_MASK,BI_N};
typedef struct {int id,set,seat,cpu,out,place,balloons,pops,hold,item,air,skid,wins,stunk;float x,y,z,vz,heading,velocity,cam,v,wheel,slide,drift,steerTime,hop,shifted;
  float boost,can,hide,spin,spinT,immune,kx,ky,settle,delay,bump,splash,outT,px,py,stuckT,backT,aimT,tx,ty,goalT,holdT,deflect_;int tgt;char notice[40];float noticeLeft,flash;} BK;   // one battle driver
typedef struct {int on,type,owner,ground,near;float x,y,z,vx,vy,vz,age,life,spin;} BShot;
typedef struct {int on,ic;float x,y,z,vx,vy,vz,age,life,size;uint32_t col;} BPuff;
#define NBK 4
#define NBSHOT 32
#define NBPUFF 72
extern BK bk[NBK];extern BShot bshot[NBSHOT];extern BPuff bpuff[NBPUFF];extern float boxT[16];extern int nbk,battleCpu,arena_,battleOver,battleWinner;extern float battleClock;
extern const char*const BNAME[BI_N];extern const char*const ARENA[NARENA][3];
void*kart_cache_lend(int bytes);void kart_cache_return(void);void battle_begin(void);void battle_update(float dt);void battle_view(int seat,BK*me,int vx,int vy,int vw,int vh);void battle_hud(int seat,BK*eye,int vx,int vy,int vw,int vh);void battle_shared(float dt);BK*battle_eye(int seat);
void bicon(int item,float x,float y,float size,float t);void kart_mask(int set,int frame,float x,float y,float kx,float ky,int z,int haze);void battle_art(int on);
extern BB*bbBall,*bbSoap,*bbLoon;
