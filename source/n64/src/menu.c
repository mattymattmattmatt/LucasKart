#include "lk.h"
State state=S_BOOT;static State prev_;static float st;int campaign,stage,story,course,picks[4]={6,1,2,3},seatPort[4]={0,1,2,3},split,won,newParts;static int cur,exch,lock_[4],seats=1,tries;const uint32_t PCOL[4]={0xffcc4d,0x69eeff,0x74f5a6,0xffa0e4};const uint8_t PTXT[4]={C_GOLD,C_CYAN,C_GREEN,C_PINK};static float wipe;static int transDir;static State nextS;static int pendRace;
int mode;static void scis(float a,float b,float c,float d){a=clampf(a+uiX,0,320);c=clampf(c+uiX,0,320);b=clampf(b+uiY,0,240);d=clampf(d+uiY,0,240);if(c<a+1)c=a+1;if(d<b+1)d=b+1;if(a>=320){a=319;c=320;}if(b>=240){b=239;d=240;}rdpq_set_scissor(a,b,c,d);}
extern void route_draw(int c,float cx,float cy,float size,float rot,color_t col,float w);
typedef struct{int u,d,l,r,a,b,z,s,cl,cr,cu,cd,L,R;}Nav;static Nav nv[4];static float rep[4];static int lastDir[4];
static void nav(float dt){for(int p=0;p<4;p++){Nav*n=&nv[p];memset(n,0,sizeof*n);if(!joypad_is_connected(p))continue;joypad_buttons_t b=joypad_get_buttons_pressed(p);joypad_inputs_t i=joypad_get_inputs(p);
    int dir=i.stick_x<-45||i.btn.d_left?1:i.stick_x>45||i.btn.d_right?2:i.stick_y>45||i.btn.d_up?3:i.stick_y<-45||i.btn.d_down?4:0;rep[p]-=dt;int go_=0;if(dir!=lastDir[p]){go_=dir;rep[p]=.36f;}else if(dir&&rep[p]<=0){go_=dir;rep[p]=.14f;}lastDir[p]=dir;
    n->l=go_==1;n->r=go_==2;n->u=go_==3;n->d=go_==4;n->a=b.a;n->b=b.b;n->z=b.z;n->s=b.start;n->cl=b.c_left;n->cr=b.c_right;n->cu=b.c_up;n->cd=b.c_down;n->L=b.l;n->R=b.r;}}
int bess_age(void){int n=story&&campaign==2?stage:(sv.books[2].cleared<14?sv.books[2].cleared:14);return n<2?1:n<5?2:n<9?3:n<13?4:5;}
extern void battle_reset_wins(void),battle_songs(void);static int pendBat,demoKeep[2];
int variant_of(int id){
  if(id==17)return 0;if(story&&id==pick){if(campaign==0)return stage<9||(stage==9&&state==S_BRIEF&&!exch)?7:stage>=11?6:0;if(campaign==1)return stage<5?7:stage>=11?6:0;if(stage>=5&&stage<=11)return 7;if(stage>=12)return 5;}
  if(id==16)return bess_age();return story&&((campaign==1&&id==6)||(campaign==2&&(id==6||id==1)))?6:0;
}
static int fs(int id){return set_for(id,variant_of(id));}
static int blink(int id){float b=fmodp(gt+id*1.46f,3.6f+id%4*.41f);return b<.15f;}
static int medals(void){return star_count(campaign);}
static int best_stars(void){if(ck(CK_ALL))return 45;int m=0;for(int i=0;i<=unlocked();i++){int s=star_count(i);if(s>m)m=s;}return m;}
static const char*rivals(void){return campaign==2&&stage==14?"Lu and Harry":NAMES[CH[campaign][stage].rival];}
static void show_stage(int i){int mx=sv.books[campaign].cleared<14?sv.books[campaign].cleared:14;stage=clampi(i,0,mx);course=CH[campaign][stage].course;tries=0;}
static void load_tour(int c){story=1;split=0;campaign=c;pick=DRV[c];show_stage(sv.books[c].cleared<14?sv.books[c].cleared:14);}
// give seat p a driver nobody before them has
static void seat_pick(int p){static const uint8_t want[6]={1,6,2,5,0,3};int k=-1;for(;;){int id=k<0?picks[p]:want[k],bad=id>=roster_size();for(int i=0;i<p;i++)bad|=picks[i]==id;if(!bad){picks[p]=id;return;}k++;}}
static void enter(State s){if(A.raw&&s!=S_BATTLE){arena_free();battle_art(0);} /* menus get the memory back */if(s!=S_RACE&&s!=S_REPLAY)replay_free();if(T.raw&&!A.raw&&s!=S_RACE&&s!=S_BATTLE)track_free(); prev_=state;state=s;st=0;cur=0;exch=0;if(s==S_HOME){story=0;split=0;seats=1;mode=M_QUICK;tt_free();if(attract){attract=0;finT=0;introT=0;picks[0]=demoKeep[0];course=demoKeep[1];snd_loops_off();}}if(s==S_CUPS)cur=gpCup;if(s==S_STAND)cur=0;if(s==S_DRIVERS){story=0;if(pick>=roster_size())pick=6;}if(s==S_COURSES&&!course_ok(course))course=0;if(s==S_VERSUS){memset(lock_,0,sizeof lock_);story=0;split=0;if(pick>=roster_size())pick=6;for(int p=1;p<seats;p++)seat_pick(p);}if(s==S_MATCH)match_begin();if(s==S_RACE&&pendRace){pendRace=0;race_begin();}if(s==S_BATTLE&&pendBat){pendBat=0;battle_songs();battle_begin();}if(s==S_VERSUS)battle_reset_wins();if(s==S_FAMILY)cur=unlocked();}
void go(State s){if(wipe>0)return;nextS=s;wipe=.001f;transDir=irand(2)?1:-1;}
static void start_race(void){pendRace=1;go(S_RACE);}
static void start_battle(void){pendBat=1;go(S_BATTLE);}
#define TICK snd(107,.4f,.9f)
#define OKS snd(108,.45f,.9f)
// ---------- shared drawing
static void header(const char*t,const char*s){pic("paddock",0,0,1,1);spr(spLogoS,66,24,1,1);txt(F_M,C_GOLD,0,128,s?22:28,"%s",t);if(s)txt(F_S,C_CYAN,0,128,35,"%s",s);ui_mode();rectc(12,43,296,1,RGBA32(120,160,225,150));}
static void hint(const char*s){txt(F_S,C_GREY,1,160,229,"%s",s);}
static void btn(int kind,float x,float y,const char*s,int on){float k=on?1+.02f*fm_sinf(gt*7):.94f;if(on){glow2d(x,y,88,24,RGBA32(255,240,170,210));}spr(spBtn[kind],x,y+2,k,k);txt(F_M,C_NAVY,1,x,y+6,"%s",s);}
static void menu_kart(int slot,int id,int finish,float x,float y,float k,float ang){
  static int key[NCARS+4]={-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1};int s=fs(id);if(key[slot]!=s*8+finish){kart_pals_load(slot,s,finish);key[slot]=s*8+finish;}
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,PRIM),(TEX0,0,PRIM,0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_filter(FILTER_BILINEAR);rdpq_set_prim_color(RGBA32(4,6,20,200));surface_t g=sprite_get_pixels(spShadow);rdpq_tex_upload(TILE0,&g,NULL);__rdpq_texture_rectangle_scaled_fx(TILE0,(int)((x-32*k)*4),(int)((y-11*k)*4),(int)((x+32*k)*4),(int)((y+9*k)*4),0,0,31*32,31*32);
  rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(k==1?FILTER_POINT:FILTER_BILINEAR);rdpq_mode_alphacompare(110);rdpq_mode_combiner(RDPQ_COMBINER_TEX);kart_sprite(slot,s,yaw_view(ang),x,y,k,k,-1,0);
}
static void stars3(float x,float y,int m,float sz){for(int i=0;i<3;i++){if(m>>i&1)ico(icons[24],0,x+(i-1)*sz*1.05f,y,sz);else{ui_mode();float r=sz*.22f;rectc(x+(i-1)*sz*1.05f-r,y-r,2*r,2*r,RGBA32(90,115,160,220));}}}
static void confetti(float age){if(age>4)return;ui_mode();static const uint32_t c[5]={0xffc94d,0x7cebff,0xff6a5e,0xffffff,0x74f5a6};for(int j=0;j<60;j++){float u=j&1?1:-1,r=(j*131%97)/97.f;float x=160+u*(156-age*(18+r*77)),y=180-age*(174+72*fm_sinf(j*7))+age*age*66;if(y<-4||y>240)continue;rectc(x,y,3+(j&1),2,RGB(c[j%5]));}}
static void wrap_bubble(int id,float y,int left,const char*s,int chars){
  float x=left?64:10,w=246;panel(x,y,w,72,left?RGBA32(24,44,86,240):RGBA32(14,62,84,240),left?RGB(0x6697c9):RGB(0x69d9f6));
  glow2d(left?36:284,y+44,34,34,RGA(PAINT[id],170));float bob=1.5f*fm_sinf(gt*2.3f+id);face(fs(id),blink(id),left?36:284,y+73+bob,62);txt(F_M,left?C_GOLD:C_CYAN,0,x+8,y+15,"%s",NAMES[id]);para(F_T,C_WHITE,x+8,y+29,w-14,chars,s);
}
// ---------- screens
#ifndef DEMO_WAIT
#define DEMO_WAIT 26
#endif
static void demo_start(void);
static void home(float dt){
  int un=unlocked();pic("title",0,0,1,1);float in=clampf(st/.7f,0,1);in=1-(1-in)*(1-in);
  glow2d(160,118,60+4*fm_sinf(gt*1.3f),34,RGBA32(255,180,70,130));
  ui_mode();for(int i=0;i<26;i++){float p=fmodp(gt*(.35f+i%5*.07f)+i*.381f,1),sp=6+i*5.6f,x=160+fm_sinf(i*2.399f)*sp,y=121+i*2.1f,w=3+i*.45f;rectc(x-w/2+2*fm_sinf(gt*1.7f+i),y,w,1,RGBA32(255,226,150,(int)(190*fm_sinf(p*PI_))));} // sunlight on the water
  float wob=fm_sinf(gt*22)*.4f;int f=(int)(gt*9)&1;
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER_TEX);rdpq_mode_alphacompare(100);rdpq_mode_filter(FILTER_POINT);
  if(un==2){sprite_t*s=spCover16;float k=clampf((st-.3f)/.7f,.01f,1)*.72f;spr(s,160,120+10*k+wob,k,k);}
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER_TEX);rdpq_mode_alphacompare(100);rdpq_mode_filter(FILTER_POINT);
  rdpq_sprite_blit(spCover[0][f],(int)(74-240*(1-in)),(int)(122+wob),&(rdpq_blitparms_t){.cx=68,.cy=50});rdpq_sprite_blit(spCover[1][f],(int)(246+240*(1-in)),(int)(122-wob),&(rdpq_blitparms_t){.cx=68,.cy=50,.flip_x=true});
  spr(spLogo,160,44+1.5f*fm_sinf(gt*1.9f),1,1);
  static const char*l[6]={"STORY","GRAND PRIX","QUICK RACE","MULTIPLAYER","TIME TRIAL","SETTINGS"};static const int kd[6]={0,0,1,0,1,2};
  for(int i=0;i<6;i++){float k=cur==i?.78f+.018f*fm_sinf(gt*7):.68f,x=57+i%3*103,y=(i>2?213:184)+(1-easeback((st-.25f-i*.06f)/.4f))*70;if(cur==i){glow2d(x,y+1,86,30,RGBA32(255,244,190,255));glow2d(x,y+1,70,22,RGBA32(255,255,255,220));}spr(spBtn[kd[i]],x,y+2,k,cur==i?1:.88f);txt(F_M,C_NAVY,1,(int)x,(int)y+6,"%s",l[i]);}
  if(st<.05f&&dt>0)snd(82,.5f,1.1f);
  if(st>.9f)txt(F_S,C_WHITE,2,308,18,"Z Trophies");
  cheat_story_check();if(joypad_get_inputs(0).btn.l){if(wipe<=0)cheat_code();return;}cheat_code_reset();
  Nav*n=&nv[0];int o=cur;if(n->l)cur=cur%3?cur-1:cur+2;if(n->r)cur=cur%3<2?cur+1:cur-2;if(n->u||n->d)cur=(cur+3)%6;if(o!=cur)TICK;
  static float idle;if(n->l||n->r||n->u||n->d||n->a||n->b||n->s||n->z||st<.1f)idle=0;idle+=dt;if(idle>DEMO_WAIT&&wipe<=0){idle=0;demo_start();}
  if(n->z){OKS;go(S_ROOM);return;}
  if(n->a||n->s){OKS;snd(81,.5f,1.2f);if(cur==0){if(!un){load_tour(0);go(S_TOUR);}else go(un==2&&sv.books[1].cleared==15&&!sv.books[2].cleared&&!star_count(2)&&!sv.celebrated?S_WELCOME:S_FAMILY);}else if(cur==3)go(S_VERSUS);else if(cur==5)go(S_OPTIONS);else{mode=cur==1?M_GP:cur==4?M_TT:M_QUICK;go(S_DRIVERS);}}
}
static void families(void){
  header("FAMILY STORIES","CHOOSE YOUR DRIVER");int un=unlocked();float w=un==2?96:140;static const int pc[3]={0,2,8};
  for(int i=0;i<=un;i++){float x=160+(i-(un+1)*.5f)*w+3;int id=DRV[i];char p[4];sprintf(p,"%d",pc[i]);scis(x,52,x+w-6,206);pic(p,x+(w-6)/2-80,52,1,1);ui_mode();rectc(x,130,w-6,76,RGBA32(12,22,52,235));rectc(x,112,w-6,18,RGBA32(12,22,52,130));story=1;campaign=i;pick=id;stage=sv.books[i].cleared<14?sv.books[i].cleared:14;face(fs(id),blink(id),x+(w-6)/2,146,un==2?78:92);story=0;
    scis(0,0,320,240);ui_mode();if(cur==i){panel(x-2,50,w-2,2,RGB(0xffc94d),RGB(0xffc94d));panel(x-2,206,w-2,2,RGB(0xffc94d),RGB(0xffc94d));panel(x-2,50,2,158,RGB(0xffc94d),RGB(0xffc94d));panel(x+w-6,50,2,158,RGB(0xffc94d),RGB(0xffc94d));}
    txt(F_M,C_GOLD,1,x+(w-6)/2,164,"%s",NAMES[id]);txt(F_S,C_WHITE,1,x+(w-6)/2,177,"%s",TOURN[i]);Book*b=&sv.books[i];if(b->cleared>=15)txt(F_S,C_GREEN,1,x+(w-6)/2,189,"COMPLETE");else txt(F_S,C_CYAN,1,x+(w-6)/2,189,b->cleared?"STAGE %d / 15":"NEW STORY",b->cleared+1);txt(F_S,C_GOLD,1,x+(w-6)/2,201,"%d / 45 stars",star_count(i));}
  int ex=sv.books[2].cleared==15;hint(ex?"A Start      C-Down AFLW Exhibition      B Back":"A Start      B Back");
  Nav*n=&nv[0];int o=cur;if(n->l)cur=imod(cur-1,un+1);if(n->r)cur=imod(cur+1,un+1);if(o!=cur)TICK;if(n->a||n->s){OKS;load_tour(cur);go(S_TOUR);}if(n->b)go(S_HOME);if(ex&&n->cd){load_tour(2);stage=14;go(S_MATCH);}
}
static const char*team(void){if(campaign==2)return stage<5?"FAMILY CUP":stage<12?"DRAGONS":"BRISBANE AFLW";if(campaign==1)return stage<5?"DRAGONS":stage<9?"STATE SQUAD":stage<11?"LIONS CAMP":"BRISBANE LIONS";return stage<9?"WESTMINSTER DRAGONS":stage<11?"AFL DRAFT":stage==11?"LIONS TRAINING":stage==12?"BRISBANE RESERVES":"BRISBANE AFL";}
static void tour(void){
  char h[40];sprintf(h,"%s  /  %s",NAMES[pick],team());header(TOURN[campaign],h);Book*b=&sv.books[campaign];const Chapter*c=&CH[campaign][stage];
  for(int i=0;i<15;i++){float x=14+i%5*33,y=50+i/5*50;int lk=i>b->cleared,on=i==stage;color_t bc=on?RGB(0xffc94d):lk?RGB(0x41567e):RGB(0x89c9e5);panel(x,y,31,46,lk?RGBA32(24,38,72,235):RGA(PAINT[CH[campaign][i].rival],220),bc);if(on)panel(x-1,y-1,33,48,RGBA32(0,0,0,0),bc);
    if(lk)txt(F_M,C_GREY,1,x+15,y+28,"%d",i+1);else{face(fs(CH[campaign][i].rival),0,x+15,y+33,29);stars3(x+15.5f,y+39,b->stars[i],9);}}
  float x=186,y=50;char p[4];sprintf(p,"%d",course);scis(x,y,x+122,y+82);pic(p,x-10,y,.9f,.72f);scis(0,0,320,240);ui_mode();rectc(x,y+58,122,24,RGBA32(10,18,44,120));rectc(x,y+82,122,64,RGBA32(12,24,56,235));
  menu_kart(8,pick,sv.paint[pick],x+32,y+80,.86f,2.35f+.1f*fm_sinf(gt));menu_kart(9,c->rival,0,x+90,y+80,.86f,-2.35f+.1f*fm_sinf(gt));
  txt(F_M,C_WHITE,1,x+61,y+97,"%s",COURSE[course][0]);txt(F_S,C_GOLD,1,x+61,y+109,"Beat %s",rivals());txt(F_S,C_CYAN,1,x+61,y+121,"%s",c->title);if(b->times[stage]){char t[16];fmt_time(t,b->times[stage]*.01f);txt(F_S,C_WHITE,1,x+61,y+134,"Best %s",t);}else txt(F_S,C_WHITE,1,x+61,y+134,"3 laps / 3 gold stars");
  ico(icons[24],0,196,208,16);txt(F_M,C_GOLD,0,207,213,"%d / 45",medals());txt(F_S,C_CYAN,0,14,211,"Kart: %s",FINISH[sv.paint[pick]]);
  if(ckOn&CK_GAME)txt(F_S,C_RED,1,160,229,"Cheats on: story progress is not saved");else hint("A Meet rival    C-Left/Right Paint    B Back");
  Nav*n=&nv[0];int o=stage;if(n->l)show_stage(stage-1);if(n->r)show_stage(stage+1);if(n->u&&stage>4)show_stage(stage-5);if(n->d&&stage+5<=sv.books[campaign].cleared)show_stage(stage+5);if(o!=stage)TICK;
  if(n->cl||n->cr){int m=best_stars(),k=sv.paint[pick];do k=imod(k+(n->cr?1:-1),8);while(FCOST[k]>m);sv.paint[pick]=k;snd(51,.5f,1);save_write();}
  if(n->a||n->s){OKS;go(S_BRIEF);}if(n->b)go(unlocked()?S_FAMILY:S_HOME);
}
static int goldy(void){return campaign==0&&stage==9?1:campaign==1&&stage==0?6:campaign==2&&stage==5?1:-1;}
static void brief(void){
  const Chapter*c=&CH[campaign][stage];char p[4];sprintf(p,"%d",course);pic(p,0,0,2,2);ui_mode();rectc(0,0,320,240,RGBA32(8,16,42,150));
  int g=goldy();txt(F_M,C_GOLD,0,14,24,"%s",c->title);txt(F_S,C_CYAN,0,14,37,!exch&&g>=0?(campaign==0?"The morning after the grand final":campaign==1?"Harry's eighth birthday":"First day at the Dragons"):"Chapter %d  /  %s",stage+1,team());
  if(g>=0&&!exch){icon_item(6,292,24,26,0);txt(F_M,C_GOLD,2,276,28,"GOLDY");}
  const char*a=c->line[exch*2],*b=c->line[exch*2+1];int ca=(int)(st*52),la=strlen(a);wrap_bubble(!exch&&g>=0?g:c->rival,48,1,a,ca<1?1:ca);if(ca>la+8)wrap_bubble(pick,126,0,b,ca-la-7);
  txt(F_S,C_GOLD,0,14,211,"Beat %s  /  %s",rivals(),COURSE[course][2]);hint(exch?"A RACE!      B Back":"A Next      START Skip to race      B Tour");
  Nav*n=&nv[0];int full=ca>la+8+(int)strlen(b);if(n->a){if(!full&&st>.15f)st=20;else if(!exch){exch=1;st=0;TICK;}else{OKS;start_race();}}if(n->s){OKS;start_race();}if(n->b){if(exch){exch=0;st=20;}else go(S_TOUR);}
}
static int cols(void){return roster_size()>16?6:4;}
static void driver_grid(int*mv,float x0,int c,float cw,float chh){(void)mv;for(int i=0;i<roster_size();i++){float x=x0+i%c*cw,y=50+i/c*chh;panel(x,y,cw-3,chh-3,RGA(PAINT[i],235),RGB(0x547097));if(c==6){glow2d(x+(cw-3)/2,y+30,20,24,RGBA32(255,255,255,60));face(fs(i),i==pick&&blink(i),x+(cw-3)/2,y+chh-4,40);continue;}face(fs(i),i==pick&&blink(i),x+(cw-3)/2,y+chh-11,31);ui_mode();rectc(x+1,y+chh-13,cw-5,9,RGBA32(12,22,52,235));}if(c==4)for(int i=0;i<roster_size();i++){float x=x0+i%c*cw,y=50+i/c*chh;txt(F_S,C_WHITE,1,x+(cw-3)/2,y+chh-5,"%s",NAMES[i]);}}
static void outline(float x,float y,float w,float h,color_t c){ui_mode();rectc(x-1,y-1,w+2,2,c);rectc(x-1,y+h-1,w+2,2,c);rectc(x-1,y,2,h,c);rectc(x+w-1,y,2,h,c);}
static int gridmove(int v,Nav*n,int c){int N=roster_size();if(n->l)v=imod(v-1,N);if(n->r)v=imod(v+1,N);if(n->u||n->d){int col=v%c,rows=1+(N-1-col)/c;v=col+c*imod(v/c+(n->d?1:-1),rows);}return v;}
static void drivers(void){
  header("DRIVER SELECT",mode==M_GP?"GRAND PRIX":mode==M_TT?"TIME TRIAL":"QUICK RACE");int c=cols();float cw=c==4?45:31,ch=c==4?42:55;driver_grid(NULL,14,c,cw,ch);outline(14+pick%c*cw,50+pick/c*ch,cw-3,ch-3,RGB(0xffc94d));
  float x=202;panel(x,50,106,165,RGBA32(14,28,66,235),RGB(0x9ac6ee));glow2d(x+53,95,54,40,RGA(PAINT[pick],150));menu_kart(8,pick,sv.paint[pick],x+53,117,1.3f,2.5f+gt*.6f);
  txt(F_M,C_WHITE,1,x+53,133,"%s",NAMES[pick]);int id=pick>=16?pick+6:pick;icon_item(id,x+18,150,24,gt);txt(F_S,C_GOLD,0,x+33,154,"%s",POWERS[id][0]);para(F_S,C_WHITE,x+7,169,96,0,POWERS[id][1]);
  ui_mode();rectc(x+4,201,98,12,RGBA32(8,16,42,220));rectc(x+7,203,7,7,RGB(FCOL[sv.paint[pick]][0]));if(!sv.paint[pick]){rectc(x+7,203,7,7,RGB(PAINT[pick]));}txt(F_S,C_CYAN,0,x+18,211,"%s",FINISH[sv.paint[pick]]);
  hint(mode==M_GP?"A Cups    C-Left/Right Paint    B Back":"A Circuits    C-Left/Right Paint    B Back");
  Nav*n=&nv[0];int o=pick;pick=gridmove(pick,n,c);if(o!=pick)TICK;if(n->cl||n->cr){int m=best_stars(),k=sv.paint[pick];do k=imod(k+(n->cr?1:-1),8);while(FCOST[k]>m);sv.paint[pick]=k;snd(51,.5f,1);save_write();}
  if(n->a||n->s){OKS;go(mode==M_GP?S_CUPS:S_COURSES);}if(n->b)go(S_HOME);
}
static void seat_leave(int p){for(int i=p;i<seats-1;i++){picks[i]=picks[i+1];seatPort[i]=seatPort[i+1];lock_[i]=lock_[i+1];}seats--;snd(110,.35f,.8f);}
static void versus(void){ // P1 is always here. Every other controller that presses Start becomes the next player
  int c=cols(),ready=1;for(int p=0;p<seats;p++)ready&=lock_[p];
  char h[40];sprintf(h,seats>1?"%d PLAYERS":"PRESS START TO JOIN",seats);header("MULTIPLAYER",h);float cw=c==4?45:31,ch=c==4?42:55,gx=c==4?72:69;driver_grid(NULL,gx,c,cw,ch);
  int spare=0;for(int q=1;q<4;q++){int in=0;for(int p=0;p<seats;p++)in|=seatPort[p]==q;if(!in&&joypad_is_connected(q))spare++;}
  for(int p=seats-1;p>=0;p--)outline(gx+picks[p]%c*cw,50+picks[p]/c*ch,cw-3,ch-3,RGB(PCOL[p]));
  for(int p=0;p<seats;p++){float x=gx+picks[p]%c*cw+(p&1?cw-14:-1),y=50+picks[p]/c*ch+(p>>1?ch-13:-1);ui_mode();rectc(x,y,11,10,RGB(0x0a1230));rectc(x+1,y+1,9,8,RGB(PCOL[p]));txt(F_S,C_WHITE,1,x+6,y+8,"%d",p+1);}
  for(int p=0;p<4;p++){float x=p&1?255:8,y=50+(p>>1)*85,m=x+28.5f;int in=p<seats;panel(x,y,57,82,in?RGBA32(14,28,66,235):RGBA32(14,24,50,170),in?RGB(PCOL[p]):RGB(0x40609a));
    if(in){int id=picks[p];txt(F_M,PTXT[p],0,x+5,y+15,"P%d",p+1);icon_item(id>=16?id+6:id,x+46,y+11,16,gt);menu_kart(8+p,id,sv.paint[id],m,y+54,.66f,(p&1?-1:1)*2.5f+.3f*fm_sinf(gt+p));txt(F_S,C_WHITE,1,(int)m,y+66,"%s",NAMES[id]);txt(F_S,lock_[p]?C_GREEN:C_GREY,1,(int)m,y+77,lock_[p]?"READY!":"Press A");}
    else{int can=p-seats<spare;txt(F_M,C_GREY,1,(int)m,y+26,"P%d",p+1);if(can&&fmodp(gt,1)>.72f)continue;txt(F_S,can?PTXT[p]:C_GREY,1,(int)m,y+46,can?"PRESS":"Plug in a");txt(F_S,can?PTXT[p]:C_GREY,1,(int)m,y+58,can?"START":"controller");}}
  if(ready&&fmodp(gt,1)<.75f)txt(F_M,C_GOLD,1,160,230,seats>1?"START  Race or battle!":"START  Battle the computer!");else if(!ready)hint(seats>1?"A Lock in     B Back":"START on another pad joins     B Back");
  int joined=0;for(int q=1;q<4;q++)if(nv[q].s&&seats<4){int in=0;for(int p=0;p<seats;p++)in|=seatPort[p]==q;if(in)continue;int p=seats++;seatPort[p]=q;lock_[p]=0;seat_pick(p);snd(109,.45f,.9f+.12f*p);joined=1;nv[q].s=0;}
  if(joined)return;
  for(int p=0;p<seats;p++){int port=seatPort[p];Nav*n=&nv[port];if(p&&!joypad_is_connected(port)){seat_leave(p);return;}
    if(!lock_[p]){int o=picks[p];picks[p]=gridmove(o,n,c);if(o!=picks[p])TICK;if(n->a||n->s){int clash=0;for(int i=0;i<seats;i++)clash|=i!=p&&lock_[i]&&picks[i]==picks[p];if(clash)snd(110,.4f,.6f);else{lock_[p]=1;OKS;}}else if(n->b){if(p){seat_leave(p);return;}go(S_HOME);}}
    else if(n->b)lock_[p]=0;else if(n->s&&ready){OKS;split=seats>1?seats:0;go(seats>1?S_MODE:S_ARENAS);return;}}
}
static void trophy(int metal,float x,float y,float h,float t);static void trophies_free(void);
static void mode_(void){ // same drivers, three ways to play
  char h[24];sprintf(h,"%d PLAYERS",split);header("MULTIPLAYER",h);static const char*t[3]={"RACE","CUP","BATTLE"},*d[3]={"3 laps, any circuit","3 races for a trophy","3 balloons, last one floating wins"},*pp[3]={"0","14","b1"};
  for(int i=0;i<3;i++){float x=12+i*101,on=cur==i;panel(x-3,52,97,158,RGBA32(14,28,66,245),on?RGB(0xffc94d):RGB(0x547097));scis(x,55,x+91,151);pic(pp[i],x-18,55,.8f,.80f);scis(0,0,320,240);ui_mode();rectc(x,130,91,21,RGBA32(8,14,38,150));if(!on)rectc(x,55,91,96,RGBA32(8,14,38,110));
    txt(F_L,on?C_GOLD:C_WHITE,1,(int)x+45,176,"%s",t[i]);para(F_S,C_CYAN,x+6,190,84,0,d[i]);
    if(i==2){for(int k=0;k<3;k++){extern void loon(int f,float x,float y,float s,int on);loon(k,x+21+k*25,64+3*fm_sinf(gt*2.4f+k*2),20,1);}}else if(i==1)trophy(3,x+45,126,58,on?gt:0);else for(int k=0;k<split;k++)face(fs(picks[k]),0,x+45+(k-(split-1)*.5f)*22,126,split>2?26:36);}
  hint("A Choose      B Back");Nav*n=&nv[0];int o=cur;if(n->l)cur=imod(cur-1,3);if(n->r)cur=imod(cur+1,3);if(o!=cur)TICK;if(n->a||n->s){OKS;trophies_free();mode=cur==1?M_GP:M_QUICK;go(cur==2?S_ARENAS:cur?S_CUPS:S_COURSES);}if(n->b){trophies_free();go(S_VERSUS);}
}
static void arenas(void){
  char s[48];if(split)sprintf(s,"BATTLE  /  %d PLAYERS",split);else sprintf(s,"BATTLE  /  %s",NAMES[pick]);header("CHOOSE AN ARENA",s);
  for(int i=0;i<NARENA;i++){float x=14+(i&1)*76,y=50+(i>>1)*82;int on=i==arena_;char p[4];sprintf(p,"b%d",i);panel(x,y,72,78,RGBA32(14,28,66,245),on?RGB(0xffc94d):RGB(0x547097));pic(p,x+3,y+3,.4125f,.41f);ui_mode();if(!on)rectc(x+3,y+3,66,49,RGBA32(8,14,38,90));txt(F_S,on?C_GOLD:C_WHITE,1,(int)x+36,(int)y+64,"%s",ARENA[i][0]);txt(F_S,C_CYAN,1,(int)x+36,(int)y+74,"%s",ARENA[i][1]);}
  float x=172;char p[4];sprintf(p,"b%d",arena_);panel(x-3,50,140,160,RGBA32(14,28,66,245),RGB(0x9ac6ee));pic(p,x,53,.8375f,.80f);txt(F_M,C_GOLD,0,(int)x+6,164,"%s",ARENA[arena_][0]);para(F_S,C_WHITE,x+6,177,126,0,ARENA[arena_][2]);
  if(split&&split<4)txt(F_S,C_GOLD,0,(int)x+6,205,"Computer drivers: %s",battleCpu?"ON":"OFF");hint(split&&split<4?"A Battle!    C-Left/Right Computer    B Back":"A Battle!      B Back");
  Nav*n=&nv[0];int o=arena_;if(n->l||n->r)arena_^=1;if(n->u||n->d)arena_^=2;if(o!=arena_)TICK;if(split&&split<4&&(n->cl||n->cr)){battleCpu^=1;TICK;}if(n->a||n->s){OKS;start_battle();}if(n->b)go(split?S_MODE:S_VERSUS);
}
static int cstep(int c,int d){do c=imod(c+d,NCOURSE);while(!course_ok(c));return c;}
static void courses(void){
  char s[48];if(split==2)sprintf(s,"%s vs %s",NAMES[pick],NAMES[picks[1]]);else if(split)sprintf(s,"%d PLAYERS",split);else sprintf(s,"%s  /  %s",mode==M_TT?"TIME TRIAL":"QUICK RACE",NAMES[pick]);header("CIRCUIT SELECT",s);int N=0;for(int i=0;i<NCOURSE;i++)N+=course_ok(i);
  static float sl;static int lc=-1;if(lc!=course){if(lc>=0)sl+=clampi(course-lc>NCOURSE/2?-1:course-lc<-NCOURSE/2?1:course-lc,-3,3);lc=course;}sl*=.78f;if(absf(sl)<.01f)sl=0;
  scis(0,46,320,220);for(int k=-1;k<=1;k++){int c=k?cstep(course,k):course;float x=160+(k+sl)*196-90;if(x<-190||x>320)continue;char p[4];sprintf(p,"%d",c);int on=!k;panel(x-3,50,186,164,RGBA32(14,28,66,245),on?RGB(0xffc94d):RGB(0x547097));pic(p,x,53,1.125f,.86f);ui_mode();rectc(x,134,180,22,RGBA32(8,14,38,150));if(!on)rectc(x,53,180,103,RGBA32(8,14,38,120));
    if(c<15)txt(F_M,C_GOLD,0,x+6,68,"%02d",c+1);else txt(F_M,C_GOLD,0,x+6,68,"SECRET");txt(F_M,C_WHITE,0,x+6,151,"%s",COURSE[c][0]);txt(F_S,C_GOLD,0,x+6,169,"%s",COURSE[c][1]);txt(F_S,C_CYAN,0,x+6,181,"%s",COURSE[c][2]);if(best_get(c)>0&&!split){char t[16];fmt_time(t,best_get(c));txt(F_S,C_WHITE,0,x+6,207,"Best %s",t);}else txt(F_S,C_WHITE,0,x+6,207,"3 laps / 8 karts");
    txt(F_S,C_GREY,0,x+6,194,"%s",COURSE[c][4]);ui_mode();route_draw(c,x+150,184,60,0,RGBA32(6,12,34,255),5);route_draw(c,x+150,184,60,0,on?RGB(0xffc94d):RGB(0x7cebff),2.4f);const int8_t*q=ROUTE[c][(int)(gt*9)&63];rdpq_set_prim_color(RGB(0xffffff));rectc(x+150+q[0]*60/256.f-2,184+(ck(CK_MIRROR)?-q[1]:q[1])*60/256.f-2,4,4,RGB(0xffffff));}
  scis(0,0,320,240);txt(F_M,C_WHITE,1,14,134,"<");txt(F_M,C_WHITE,1,306,134,">");hint("A Race!      B Back");
  Nav*n=&nv[0];int o=course;if(n->l)course=cstep(course,-1);if(n->r)course=cstep(course,1);for(int k=0;k<3;k++){if(n->L)course=cstep(course,-1);if(n->R)course=cstep(course,1);}if(o!=course)TICK;if(n->a||n->s){OKS;start_race();}if(n->b)go(split?S_MODE:S_DRIVERS);
}
static void options(void){
  header("SETTINGS",NULL);int pal=get_tv_type()==TV_PAL;static const char*lv[4]={"OFF","LOW","MID","HIGH"},*pc[3]={"CLUB","PRO","ACE"},*sf[3]={"SOFT","NORMAL","FAST"},*oo[2]={"OFF","ON"};
  const char*lab[12]={"Music","Effects","Rivals","Minimap","Stick feel","Auto throttle","Rumble","Frame rate","PAL 60 Hz","Reset story","Race messages","Cheats"};const char*val[12]={lv[sv.music],lv[sv.fx],pc[sv.pace],oo[sv.radar],sf[sv.stick],oo[sv.auto_],oo[sv.rumble],sv.fps?"30 LOCK":"SMOOTH",oo[sv.pal60],">>",oo[!sv.quiet],">>"};
  static const uint8_t ord[12]={0,1,2,3,10,4,5,6,7,8,11,9};int rows[12],N=0;for(int i=0;i<12;i++)if((ord[i]!=8||pal)&&(ord[i]!=11||cheats_any()))rows[N++]=ord[i];
  for(int i=0;i<N;i++){int r=rows[i];float y=45+i*(N>11?14.4f:15.4f);panel(40,y,240,N>11?12.8f:13.5f,cur==i?RGBA32(40,74,130,245):RGBA32(18,34,74,225),cur==i?RGB(0xffc94d):RGB(0x40609a));txt(F_T,cur==i?C_GOLD:C_WHITE,0,50,y+11,"%s",lab[r]);txt(F_T,C_CYAN,2,270,y+11,"%s",val[r]);}
  hint("Left/Right Change    Z Controls    B Save and back");Nav*n=&nv[0];int o=cur;if(n->u)cur=imod(cur-1,N);if(n->d)cur=imod(cur+1,N);if(o!=cur)TICK;int d=(n->r||n->a)?1:n->l?-1:0,r=rows[cur];
  if(d){OKS;switch(r){case 0:sv.music=imod(sv.music+d,4);break;case 1:sv.fx=imod(sv.fx+d,4);break;case 2:sv.pace=imod(sv.pace+d,3);break;case 3:sv.radar^=1;break;case 4:sv.stick=imod(sv.stick+d,3);break;case 5:sv.auto_^=1;break;case 6:sv.rumble^=1;break;case 7:sv.fps^=1;break;case 8:sv.pal60^=1;break;case 9:if(n->a)go(S_RESET);break;case 10:sv.quiet^=1;break;case 11:if(n->a)go(S_CHEATS);break;}extern void apply_video(void);apply_video();}
  if(n->z){OKS;save_write();go(S_HELP);}if(n->b||n->s){save_write();go(S_HOME);}
}
static void cheats_(void){
  header("CHEATS","TOP SECRET");for(int i=0;i<CK_N;i++){float y=46+i*14.6f;int f=cheat_found(i),on=ck(i);panel(40,y,240,13,cur==i?RGBA32(40,74,130,245):RGBA32(18,34,74,225),cur==i?RGB(0xffc94d):RGB(0x40609a));
    txt(F_T,!f?C_GREY:cur==i?C_GOLD:C_WHITE,0,50,y+11,"%s",f?CHEATS[i].name:"???");txt(F_T,!f?C_GREY:on?C_GREEN:C_CYAN,2,270,y+11,"%s",!f?"LOCKED":!on?"OFF":i==CK_TINY?(ck(CK_RIVALS)?"RIVALS":"EVERYONE"):"ON");}
  int f=cheat_found(cur);txt(F_S,f?C_WHITE:C_GOLD,1,160,218,"%s%s",f?"":"Challenge: ",f?CHEATS[cur].what:CHEATS[cur].how);if(f&&CK_GAME>>cur&1)txt(F_S,C_RED,1,160,230,"While this is on, times and story are not saved.");else hint(f?"Left/Right Change    B Back":"Or find its code...    B Back");
  Nav*n=&nv[0];int o=cur;if(n->u)cur=imod(cur-1,CK_N);if(n->d)cur=imod(cur+1,CK_N);if(o!=cur)TICK;
  if(n->a||n->l||n->r){if(!f)snd(110,.4f,.6f);else{OKS;if(cur==CK_TINY){int v=ck(CK_TINY)?1+ck(CK_RIVALS):0;v=imod(v+(n->l?-1:1),3);cheat_set(CK_TINY,v>0);cheat_set(CK_RIVALS,v==2);}else cheat_set(cur,!ck(cur));if(cur==CK_FARTS&&ck(CK_FARTS))fart();}}
  if(n->b||n->s){save_write();go(S_OPTIONS);}
}
static void helps(void){
  header("CONTROLS",NULL);static const char*r[11][2]={{"Stick / D-pad","Steer, move through menus"},{"A / B","Accelerate / brake"},{"R","Tap to hop. Hold in a turn to drift: 3 turbos"},{"R in the air","Trick! Land it for a boost"},{"Behind a kart","Slipstream, then slingshot past"},{"Z or L","Use your item"},{"C-Down","Look behind"},{"C-Right","Horn. Rivals ahead move over"},{"C-Up / C-Left","Back on track / next song"},{"Multiplayer","Up to 4 pads, press Start to join"},{"In battle","Down + Z fires back, Up + Z lobs soap"}};
  for(int i=0;i<11;i++){float y=46+i*15.8f;ui_mode();rectc(14,y,292,15,i&1?RGBA32(12,24,58,215):RGBA32(26,54,96,230));rectc(14,y,3,15,RGB(0x7cebff));txt(F_T,C_CYAN,0,24,(int)y+12,"%s",r[i][0]);txt(F_T,C_WHITE,0,108,(int)y+12,"%s",r[i][1]);}hint("B Back");if(nv[0].b||nv[0].a||nv[0].s)go(S_OPTIONS);
}
static void resets(void){header("RESET STORY",NULL);panel(30,74,260,80,RGBA32(40,20,40,235),RGB(0xff6a5e));para(F_T,C_WHITE,42,92,236,0,"This clears every story, star and earned paint job. Best times and settings stay. Hold Z and press A to reset.");hint("Z + A Reset      B Cancel");joypad_inputs_t i=joypad_get_inputs(0);if(i.btn.z&&nv[0].a){save_reset_story();snd(83,.6f,1);go(S_HOME);}else if(nv[0].b)go(S_OPTIONS);}
static void creditsS(void){
  pic("hill",0,0,1,1);ui_mode();rectc(0,0,320,240,RGBA32(8,16,42,120));spr(spLogo,160,42,.9f,.9f);int dbg=campaign;
  txt(F_M,C_GOLD,1,160,88,dbg==0?"BRISBANE  /  AFL DEBUT":dbg==1?"BROTHERS IN ARMS":"THE ROAR OF FIVE");
  for(int j=0;j<16;j++){float x=36+j%8*35.5f,y=128+j/8*40+2*fm_sinf(gt*3+j);face(j,blink(j),x,y,34);}
  para(F_T,C_WHITE,30,180,264,0,dbg==0?"\"Seven for Brisbane, one for the family highlight reel!\"":dbg==1?"\"Here comes number twelve!\" Two brothers, one Lions side.":"\"Harry, grab the drinks!\" The whole family is here.");
  txt(F_S,C_CYAN,1,160,214,"N64 edition with a hand from Matty P from I.T.");confetti(fmodp(st,6));hint(dbg==0?"A Play as Harry      B Stories":dbg==1?"A Meet someone new":"A Family stories");
  if(st>.6f){Nav*n=&nv[0];if(n->a||n->s){OKS;if(dbg==0){load_tour(1);go(S_TOUR);}else go(dbg==1?S_WELCOME:full_cup()?S_BONUS:S_FAMILY);}if(n->b)go(S_FAMILY);}
}
static void welcome(void){
  pic("0",0,0,2,2);ui_mode();rectc(0,0,320,240,RGBA32(30,20,60,150));glow2d(160,110,120,80,RGBA32(255,170,130,150));face(5,blink(5),160,122,92);face(6,blink(6),84,136,62);face(1,blink(1),236,136,62);face(22,blink(16),160,158+1.5f*fm_sinf(gt*2),66);
  txt(F_L,C_GOLD,1,160,184,"WELCOME, BESSICA!");txt(F_T,C_WHITE,1,160,199,"\"Boys, meet your new little sister.\"");txt(F_S,C_CYAN,1,160,213,"Harry puts his first Dragons jumper beside her.");hint("A Start her story");if(st>.6f&&(nv[0].a||nv[0].s)){OKS;sv.celebrated|=1;save_write();load_tour(2);go(S_TOUR);}
}
static void bonus(void){header("FAMILY CHAMPION","ALL 135 STARS");pic("15",40,52,1.5f,1.1f);face(17,blink(17),104,186,96);menu_kart(8,17,0,216,180,1.5f,2.7f+.3f*fm_sinf(gt));txt(F_M,C_GOLD,1,160,200,"BESSIE & BACKYARD UNLOCKED");confetti(fmodp(st,5));hint("A Race as Bessie");sv.celebrated|=2;if(nv[0].a||nv[0].s){story=0;split=0;pick=17;course=15;save_write();start_race();}if(nv[0].b){save_write();go(S_HOME);}}
#ifdef DEV_PODIUM
void podium_dev(void);void menu_init(void){podium_dev();}
#elif defined(DEV)&&!defined(DEV_BOOT)
void menu_init(void){enter(S_HOME);}
#else
void menu_init(void){enter(S_BOOT);}
#endif

// ---------- drawn over the race
static const char*const OR[9]={"","1st","2nd","3rd","4th","5th","6th","7th","8th"};
static void gp_score(void);static int newBest,ttWon;static float oldBest;
void race_fanfare(void){int w=finishPlace<=3;if(story){w=!(rival&&rival->done&&rival->finishTime<cars[0].finishTime)&&!(rival2&&rival2->done&&rival2->finishTime<cars[0].finishTime);won=w;snd(w?96:95,.6f,1);}else snd(w?63:95,.6f,1);}
void race_finished(void){ // called once
  won=finishPlace;newParts=0;newBest=0;musicDuck=.85f;cheat_race_done();
  if(story){int w=1;if(rival&&rival->done&&rival->finishTime<cars[0].finishTime)w=0;if(rival2&&rival2->done&&rival2->finishTime<cars[0].finishTime)w=0;won=w;int before=best_stars();Book*b=&sv.books[campaign];if(cheated){state=S_RESULT;st=0;cur=0;return;}b->stars[stage]|=earned;int cs=(int)(cars[0].finishTime*100);if(cs>65535)cs=65535;if(!b->times[stage]||cs<b->times[stage])b->times[stage]=cs;
    if(w){if(b->cleared<stage+1)b->cleared=stage+1;tries=0;}else tries++;int after=best_stars();for(int i=1;i<8;i++)if(FCOST[i]>before&&FCOST[i]<=after){newParts=i;sv.paint[pick]=i;}save_write();state=S_RESULT;}
  else{oldBest=best_get(course);if(!split&&!cheated&&best_set(course,cars[0].finishTime)){newBest=1;save_write();}state=S_END;if(mode==M_GP){gp_score();state=S_STAND;}if(mode==M_TT)ttWon=tt_finish();}
  st=0;cur=0;
}
static void dim(int a){uiX=uiY=0;scis(0,0,320,240);ui_mode();rectc(0,0,320,240,RGBA32(8,16,42,a));}
static void rows_btn(const char**l,int n,float y){for(int i=0;i<n;i++){float w=276.f/n-6,x=22+i*276.f/n+3;panel(x,y,w,20,cur==i?RGBA32(255,196,60,255):RGBA32(26,50,98,240),cur==i?RGB(0xfff8c0):RGB(0x5f86c0));txt(F_M,cur==i?C_NAVY:C_WHITE,1,x+w/2,y+15,"%s",l[i]);}Nav*q=&nv[0];int o=cur;if(q->l)cur=imod(cur-1,n);if(q->r)cur=imod(cur+1,n);if(o!=cur)TICK;}
static void pause_(void){
  dim(150);uiY=(int)(-60*(1-easeout(st/.18f)));panel(20,58,280,120,RGBA32(14,28,66,240),RGB(0x7cebff));txt(F_L,C_GOLD,1,160,88,"PAUSED");Run*r=&cars[0].run;if(!split)txt(F_S,C_WHITE,1,160,102,"%d / %d coins      +%d.%d%% top speed",r->total,coin_limit(),r->total*3/10,r->total*3%10);if(story)txt(F_S,C_CYAN,1,160,114,"Beat %s to clear this stage",rivals());txt(F_S,C_GOLD,1,160,130,"Now playing: %s     C-Left next song",song_name(race_song()));
  const char*l[4]={"RESUME","RESTART",story?"TOUR":mode==M_GP?"CUPS":"CIRCUITS","HOME"};rows_btn(l,4,146);int ps=0;for(int p=0;p<humans();p++){Nav*q=&nv[split?seatPort[p]:0];ps|=q->s;if(q->cl){next_song();TICK;}}
  if(nv[0].a){OKS;if(cur==0)state=S_RACE;else if(cur==1)start_race();else if(cur==2)go(story?S_TOUR:mode==M_GP?S_CUPS:S_COURSES);else go(S_HOME);}else if(st>.1f&&(ps||nv[0].b))state=S_RACE;
}
void battle_pause(void){state=S_BPAUSE;st=0;cur=0;TICK;}
void battle_finished(void){state=S_BEND;st=0;cur=0;musicDuck=.85f;}
static void bpause(void){
  dim(150);panel(20,64,280,108,RGBA32(14,28,66,240),RGB(0x7cebff));txt(F_L,C_GOLD,1,160,94,"PAUSED");txt(F_S,C_CYAN,1,160,109,"%s",ARENA[arena_][0]);txt(F_S,C_GOLD,1,160,124,"Now playing: %s     C-Left next song",song_name(race_song()));
  static const char*l[4]={"RESUME","RESTART","ARENAS","HOME"};rows_btn(l,4,140);int ps=0;for(int p=0;p<humans();p++){Nav*q=&nv[split?seatPort[p]:0];ps|=q->s;if(q->cl){next_song();TICK;}}
  if(nv[0].a){OKS;if(cur==0)state=S_BATTLE;else if(cur==1)start_battle();else go(cur==2?S_ARENAS:S_HOME);}else if(st>.1f&&(ps||nv[0].b))state=S_BATTLE;
}
static void bend(void){ // a card each, winner first
  extern void loon(int f,float x,float y,float s,int on);dim(140);int n=clampi(nbk,2,NBK),o[NBK]={0};for(int i=0;i<n;i++)o[i]=i;for(int i=0;i<n;i++)for(int j=i+1;j<n;j++)if(bk[o[j]].place<bk[o[i]].place){int t=o[i];o[i]=o[j];o[j]=t;}
  float w=n==4?70:n==3?94:110,gapx=n==4?4:5,x=160-(n*w+(n-1)*gapx)*.5f;txt(F_L,C_GOLD,1,160,44,"%s WINS!",NAMES[bk[o[0]].id]);
  for(int i=0;i<n;i++,x+=w+gapx){int p=o[i];BK*c=&bk[p];int m=x+w/2;panel(x,54,w,130,RGBA32(14,28,66,240),RGB(PCOL[p]));if(c->cpu)txt(F_S,C_GREY,1,m,67,"%s",NAMES[c->id]);else txt(F_S,PTXT[p],1,m,67,"P%d %s",p+1,NAMES[c->id]);face(c->set,0,m,122,52);
    txt(F_L,i?C_WHITE:C_GOLD,1,m,141,"%s",OR[clampi(c->place,1,4)]);for(int k=0;k<3;k++)loon(p,m+(k-1)*14,145,13,k<c->balloons);txt(F_S,C_CYAN,1,m,173,c->pops==1?"%d pop":"%d pops",c->pops);if(c->wins)txt(F_S,C_GOLD,1,m,182,c->wins==1?"%d win":"%d wins",c->wins);}
  confetti(st);static const char*l[4]={"REMATCH","ARENAS","DRIVERS","HOME"};rows_btn(l,4,198);if(st>.7f&&(nv[0].a||nv[0].s)){OKS;if(cur==0)start_battle();else go(cur==1?S_ARENAS:cur==2?S_VERSUS:S_HOME);}
}
static void podium(void){ // three or four players: a card each, winner first
  int n=split,o[4];for(int p=0;p<n;p++)o[p]=p;for(int i=0;i<n;i++)for(int j=i+1;j<n;j++)if(race_rank(&cars[o[j]])<race_rank(&cars[o[i]])){int t=o[i];o[i]=o[j];o[j]=t;}
  char b[16];float w=n==4?70:94,gapx=n==4?4:5,x=160-(n*w+(n-1)*gapx)*.5f;txt(F_L,C_GOLD,1,160,44,"%s WINS!",NAMES[cars[o[0]].id]);
  for(int i=0;i<n;i++,x+=w+gapx){int p=o[i];Car*c=&cars[p];float m=x+w/2,bl=1e9;panel(x,54,w,130,RGBA32(14,28,66,240),RGB(PCOL[p]));txt(F_S,PTXT[p],1,m,67,"P%d %s",p+1,NAMES[c->id]);face(c->set,0,m,122,52);
    txt(F_L,race_rank(c)==1?C_GOLD:C_WHITE,1,m,141,"%s",OR[race_rank(c)]);fmt_time(b,c->finishTime);txt(F_S,C_WHITE,1,m,154,"%s",b);for(int k=0;k<3;k++)bl=minf(bl,c->run.laps[k]-(k?c->run.laps[k-1]:0));fmt_time(b,bl);txt(F_S,C_CYAN,1,m,166,"Lap %s",b);txt(F_S,C_GOLD,1,m,178,c->run.total==1?"%d coin":"%d coins",c->run.total);}
}
static void trophy(int metal,float x,float y,float h,float t);static const char*const METN[4]={"","BRONZE","SILVER","GOLD"};
static void tt_card(void){ // medals for the time, and how it went against the ghost
  char b[16];float me=cars[0].finishTime;static const uint32_t mc[3]={0xffc94d,0xc9d6ea,0xd98a4e};static const char*mn[3]={"GOLD","SILVER","BRONZE"};txt(F_S,C_CYAN,1,256,54,"MEDAL TIMES");
  for(int i=0;i<3;i++){int got=me<=ttMedal[i];float y=60+i*19;panel(214,y,84,17,got?RGA(mc[i],150):RGBA32(24,40,78,230),got?RGB(mc[i]):RGB(0x40609a));txt(F_S,got?C_WHITE:C_GREY,0,219,(int)y+12,"%s",mn[i]);fmt_time(b,ttMedal[i]);txt(F_S,got?C_WHITE:C_GREY,2,295,(int)y+12,"%s",b);}
  txt(F_S,C_GOLD,1,256,132,"%s GHOST",ttWon&&ttOwn?"YOUR":ttOwn?"YOUR":NAMES[cars[1].id]);fmt_time(b,ttTime);txt(F_T,C_WHITE,1,256,146,"%s",b);float d=me-ttTime;txt(F_M,d<0?C_GREEN:C_RED,1,256,164,"%s%.2f",d<0?"-":"+",absf(d));if(ttWon)txt(F_S,C_GREEN,1,256,178,"NEW GHOST SAVED");}
static void end_(void){
  dim(140);uiY=(int)(-230*(1-easeback(st/.42f)));char b[16];if(split>2)podium();else if(split){txt(F_L,C_GOLD,1,160,44,"RACE RESULTS");for(int p=0;p<2;p++){Car*c=&cars[p];float x=p?164:14;panel(x,54,142,116,RGBA32(14,28,66,240),p?RGB(0x69eeff):RGB(0xffcc4d));face(c->set,0,x+36,140,62);txt(F_M,p?C_CYAN:C_GOLD,0,x+8,70,"P%d  %s",p+1,NAMES[c->id]);txt(F_L,race_rank(c)==1?C_GOLD:C_WHITE,1,x+100,108,"%s",OR[race_rank(c)]);fmt_time(b,c->finishTime);txt(F_M,C_WHITE,1,x+100,128,"%s",b);float bl=1e9;for(int i=0;i<3;i++)bl=minf(bl,c->run.laps[i]-(i?c->run.laps[i-1]:0));fmt_time(b,bl);txt(F_S,C_CYAN,1,x+71,152,"Best lap %s",b);txt(F_S,C_GOLD,1,x+71,164,"%d coins",c->run.total);}
    float d=cars[0].finishTime-cars[1].finishTime;txt(F_T,C_WHITE,1,160,184,"%s wins the duel by %.3fs",NAMES[cars[d<0?0:1].id],absf(d));}
  else{panel(14,18,292,172,RGBA32(14,28,66,240),RGB(0x7cebff));txt(F_M,C_WHITE,0,24,35,"%s",COURSE[T.id][0]);txt(F_M,cheated?C_RED:newBest?C_GOLD:C_CYAN,2,296,35,cheated?"CHEATS: NOT SAVED":newBest?"NEW BEST TIME!":mode==M_TT?"TIME TRIAL":"QUICK RACE");
    face(cars[0].set,blink(pick),64,118,78);int md=0;if(mode==M_TT){float q=cars[0].finishTime;md=q<=ttMedal[0]?3:q<=ttMedal[1]?2:q<=ttMedal[2]?1:0;txt(F_M,md==3?C_GOLD:C_WHITE,1,64,146,"%s",md?METN[md]:"NO MEDAL");}else txt(F_L,finishPlace==1?C_GOLD:C_WHITE,1,64,146,"%s",OR[finishPlace]);txt(F_S,C_GOLD,1,64,160,"%d / %d coins",cars[0].run.total,coin_limit());txt(F_S,C_CYAN,1,64,172,"%d drift%s  %d trick%s",cars[0].run.drifts,cars[0].run.drifts==1?"":"s",cars[0].run.tricks,cars[0].run.tricks==1?"":"s");
    float f=1e9;int fi=0;for(int i=0;i<3;i++){float l=cars[0].run.laps[i]-(i?cars[0].run.laps[i-1]:0);if(l<f){f=l;fi=i;}}for(int i=0;i<3;i++){float l=cars[0].run.laps[i]-(i?cars[0].run.laps[i-1]:0);panel(124,44+i*19,82,17,i==fi?RGBA32(20,80,90,255):RGBA32(30,54,100,255),i==fi?RGB(0x7cebff):RGB(0x40609a));txt(F_S,C_WHITE,0,130,56+i*19,"L%d",i+1);fmt_time(b,l);txt(F_T,i==fi?C_CYAN:C_WHITE,2,200,57+i*19,"%s",b);}
    fmt_time(b,cars[0].finishTime);txt(F_S,C_WHITE,0,126,116,"TOTAL");txt(F_L,C_GOLD,1,165,140,"%s",b);if(oldBest>0){fmt_time(b,oldBest);txt(F_S,C_GREY,1,165,156,"Previous best %s",b);}
    if(mode==M_TT){tt_card();if(md)trophy(md,34,118,40,st);}else{int o[NCARS];for(int i=0;i<NCARS;i++){int r=race_rank(&cars[i])-1;while(r<NCARS-1){int t=0;for(int k=0;k<i;k++)if(o[k]==r)t=1;if(!t)break;r++;}o[i]=r;}for(int i=0;i<NCARS;i++){float y=54+o[i]*16.5f;if(i==0){ui_mode();rectc(214,y-10,84,14,RGBA32(255,196,60,70));}txt(F_S,i?C_WHITE:C_GOLD,0,218,y,"%d  %s",o[i]+1,NAMES[cars[i].id]);}}}
  uiY=0;if(mode==M_TT?ttWon||newBest:finishPlace<=3||newBest)confetti(st);const char*l[4]={split?"REMATCH":"RETRY","CIRCUITS","DRIVERS","HOME"};rows_btn(l,4,198);if(st>.7f&&(nv[0].a||nv[0].s)){OKS;if(cur==0)start_race();else go(cur==1?S_COURSES:cur==2?(split?S_VERSUS:S_DRIVERS):S_HOME);}
}
static void result_(void){
  const Chapter*c=&CH[campaign][stage];dim(150);uiY=(int)(-230*(1-easeback(st/.42f)));panel(14,16,292,174,RGBA32(14,28,66,242),won?RGB(0xffc94d):RGB(0xff6a5e));int dual=campaign==2&&stage==14,id=c->rival;if(dual&&!won&&rival2->done&&(!rival->done||rival2->finishTime<rival->finishTime))id=1;
  txt(F_L,won?C_GOLD:C_WHITE,0,24,44,won?(dual?"BOTH RIVALS BEATEN":"RIVAL BEATEN!"):"REMATCH?");char b[16];fmt_time(b,cars[0].finishTime);txt(F_M,C_CYAN,2,298,30,"%s  %s",OR[finishPlace],b);
  Car*rc=dual&&id==1?rival2:rival;if(!won&&rc->done)txt(F_S,C_GOLD,2,298,44,"+%.2fs to %s",cars[0].finishTime-rc->finishTime,NAMES[id]);
  glow2d(54,94,40,36,RGA(PAINT[id],160));face(rc->set,blink(id),54,120,74);txt(F_M,C_WHITE,1,54,136,"%s",NAMES[id]);para(F_T,C_WHITE,98,62,200,(int)(st*60)+1,won?c->win:dual&&id==1?"I got there first, Bess. Next time, watch where I drop the bin!":c->lose);
  stars3(40+16,152,sv.books[campaign].stars[stage],18);txt(F_S,C_GOLD,1,56,176,"%d / 45 stars",medals());Run*r=&cars[0].run;
  if(cheated)txt(F_T,C_RED,1,198,162,"Cheats on: nothing saved");if(newParts){ui_mode();rectc(98,150,200,16,RGBA32(255,196,60,60));txt(F_T,C_GOLD,1,198,162,"New paint: %s!",FINISH[newParts]);}txt(F_S,C_CYAN,1,198,180,"%d/%d coins   %d drifts   %d hoops",r->total,coin_limit(),r->drifts,r->nhoops);
  uiY=0;if(won)confetti(st);const char*l[3]={cheated?"RACE AGAIN":won?(stage==14?(campaign==2?"EXHIBITION":"AFL DEBUT"):"NEXT STAGE"):"TRY AGAIN","RACE AGAIN","TOUR"};int two=!won||cheated;if(two)l[1]=l[2];rows_btn(l,two?2:3,198);
  if(st>.7f&&(nv[0].a||nv[0].s)){OKS;if(cur==0){if(!won||cheated)start_race();else if(stage==14)go(S_MATCH);else{show_stage(stage+1);go(S_BRIEF);}}else if(cur==1&&!two)start_race();else go(S_TOUR);}
}
#include "menu_more.h"
static State repFrom;void replay_done(void){state=repFrom;st=9;}
static void replay_offer(void){if(!replay_ready()||st<.7f)return;txt(F_S,C_CYAN,1,160,233,"Z  Watch the replay");if(nv[0].z){OKS;repFrom=state;replay_start();}}
void menu_overlay(float dt){st+=dt;nav(dt);if(state==S_PAUSE)pause_();else if(state==S_END)end_();else if(state==S_RESULT)result_();else if(state==S_BPAUSE)bpause();else if(state==S_BEND)bend();else if(state==S_STAND)stand_();uiX=uiY=0;if(state==S_END||state==S_RESULT||state==S_STAND)replay_offer();cheat_toast(dt);}
void menu_pause(void){state=S_PAUSE;st=0;cur=0;TICK;}
int menu_a(void){return nv[0].a||nv[0].s;}int menu_b(void){return nv[0].b;}
void menu_frame(float dt){
  st+=dt;nav(dt);if(wipe>0)memset(nv,0,sizeof nv);scis(0,0,320,240);if(state!=S_HOME&&state!=S_BOOT&&state!=S_PODIUM&&state!=S_MATCH&&state!=S_BRIEF&&st<.42f)uiX=(int)(transDir*64*(1-easeout(st/.42f)));
  switch(state){case S_HOME:home(dt);break;case S_FAMILY:families();break;case S_TOUR:tour();break;case S_BRIEF:brief();break;case S_DRIVERS:drivers();break;case S_COURSES:courses();break;case S_VERSUS:versus();break;case S_OPTIONS:options();break;case S_CREDITS:creditsS();break;case S_WELCOME:welcome();break;case S_HELP:helps();break;case S_RESET:resets();break;case S_BONUS:bonus();break;case S_CHEATS:cheats_();break;case S_MODE:mode_();break;case S_ARENAS:arenas();break;case S_MATCH:match_frame(dt);break;case S_CUPS:cups();break;case S_PODIUM:podium_();break;case S_BOOT:boot();break;case S_ROOM:room();break;default:break;}uiX=uiY=0;
  cheat_toast(dt);
}
// chequered wipe between screens. returns true on the frame when the screen is covered.
int wipe_frame(float dt){
  if(wipe<=0)return 0;float o=wipe;wipe+=dt*3.2f;int sw=o<1&&wipe>=1;if(sw){snd(83,.35f,1.4f);enter(nextS);}
  float u=wipe<1?wipe:2-wipe;if(wipe>=2){wipe=0;return 0;}scis(0,0,320,240);ui_mode();rdpq_mode_blender(0);
  for(int j=0;j<15;j++){float w=u*360-((j&1)?20:0);if(w<=0)continue;if(w>320)w=320;int right=(transDir>0)==(wipe<1);float x=right?0:320-w;rectc(x,j*16,w,16,RGB(0x111935));for(int i=0;i<20;i++)if((i+j)&1){float cx=i*16;if(cx>=x&&cx+16<=x+w)rectc(cx,j*16,16,16,RGB(0x24365e));}float ex=right?w-5:320-w;rectc(ex,j*16,5,16,RGB(0xffca57));}
  return sw;
}
int scene_song(int s){if(s==S_RACE&&finT>.6f)s=story?S_RESULT:S_END;switch(s){case S_RACE:case S_PAUSE:case S_REPLAY:case S_BATTLE:case S_BPAUSE:return race_song();case S_BEND:return 37;case S_BRIEF:case S_TOUR:case S_FAMILY:return 36;case S_END:case S_STAND:return finishPlace<=3?37:38;case S_PODIUM:return 39;case S_BOOT:return -1;case S_ROOM:return 39;case S_CUPS:return 35;case S_RESULT:return won?37:38;case S_CREDITS:case S_WELCOME:case S_BONUS:return 39;case S_MATCH:return 14;case S_DRIVERS:case S_VERSUS:case S_MODE:case S_ARENAS:return 35;default:return 15;}}
