#include "lk.h"
#include <malloc.h>
extern int wipe_frame(float dt);extern void demo_step(float dt),demo_card(void),arena_card(void);extern void menu_pause(void),race_finished(void);
static int dbg;static float cpuMs;
#include "vi.h"
#ifndef DEV_LEGT
#define DEV_LEGT 4.5f   /* seconds per leg of a test tour */
#endif
// Flashcart menus tell a game which TV standard to use, and some guess it from the ROM header (EverDrive 64 v1/v2 pick NTSC for a
// region-free ROM). NTSC timing out of a PAL console can give no picture at all. So measure the real video clock instead:
// 49.66 MHz on PAL, 48.68 on NTSC and 48.63 on PAL-M, against the CPU counter, which runs at 46.875 MHz on every console.
static void detect_console(void){
  disable_interrupts();
  *VI_ORIGIN=0;*VI_WIDTH=320;*VI_V_INTR=2;*VI_BURST=0x03E52239;*VI_V_TOTAL=525;*VI_H_TOTAL=3093;*VI_H_TOTAL_LEAP=0x0C150C15;
  *VI_H_VIDEO=0;*VI_V_VIDEO=0;*VI_V_BURST=0x000E0204;*VI_X_SCALE=0x200;*VI_Y_SCALE=0x400;*VI_CTRL=0x3202;*VI_V_CURRENT=0;
  uint32_t start=TICKS_READ(),edge[5];int n=0;uint32_t last=*VI_V_CURRENT&0x3FF;
  while(n<5&&TICKS_SINCE(start)<TICKS_FROM_MS(250)){uint32_t v=*VI_V_CURRENT&0x3FF;if(v+100<last)edge[n++]=TICKS_READ();last=v;}
  *VI_V_CURRENT=0;enable_interrupts();
#ifdef DEV
  debugf("tv: menu says %d, fields %d, %lu ticks\n",__boot_tvtype,n,n==5?(unsigned long)((edge[4]-edge[1])/3):0ul);
#endif
  if(n<5)return; // no usable reading: keep what the menu said
  float ms=(edge[4]-edge[1])/3/46875.f; // 526 half-lines of 3094 clocks: 16.39 ms on PAL, 16.71 ms on NTSC
  if(ms>16.2f&&ms<16.55f)__boot_tvtype=TV_PAL;else if(ms>=16.55f&&ms<16.9f&&__boot_tvtype==TV_PAL)__boot_tvtype=TV_NTSC;
}
void apply_video(void){static int cur=-1;int want=sv.pal60&&get_tv_type()==TV_PAL;if(want!=cur){if(cur>=0||want)vi_set_timing_preset(want?&VI_TIMING_PAL60:&VI_TIMING_PAL);cur=want;}display_set_fps_limit(sv.fps?30:0);}
void race_begin(void){
  rspq_wait();faces_free();pics_free();snd_loops_off();track_free();arena_free();battle_art(0);
#ifdef DEV
  struct mallinfo a=mallinfo();
#endif
  track_load(course);race_songs();if(mode==M_TT)tt_prepare();race_start();if(mode==M_TT)tt_ghost();replay_begin();{static int lastc=-1;cine_begin(course!=lastc);lastc=course;}
#ifdef DEV
  struct mallinfo b=mallinfo();debugf("track %d: heap %d -> %d KB, sys %d\n",course,a.uordblks/1024,b.uordblks/1024,get_memory_size()/1024);
#endif
}
static void pads(void){
  for(int p=0;p<humans();p++){int port=split?seatPort[p]:0;joypad_inputs_t i=joypad_get_inputs(port);joypad_buttons_t b=joypad_get_buttons_pressed(port);Pad*q=&pads_[p];
    float d=.13f,a=clampf((absf(i.stick_x)/78.f-d)/(1-d),0,1);a=sv.stick==0?a*(.45f+.55f*a):sv.stick==2?minf(1,a*1.25f):a*(.7f+.3f*a);q->x=i.btn.d_left?-1:i.btn.d_right?1:signf(i.stick_x)*a;
    q->a=i.btn.a;q->gas=i.btn.a||sv.auto_?1:0;q->brake=i.btn.b;if(q->brake)q->gas=0;q->drift=i.btn.r;q->item=(b.z||b.l)&&count_<=0;q->reset=b.c_up;q->back=i.btn.c_down&&count_<=0;q->y=i.stick_y>42||i.btn.d_up?1:i.stick_y<-42||i.btn.d_down?-1:0;
    if(attract){*q=(Pad){0};autopilot(&cars[p],q,p);continue;}
#ifdef DEMO
    if(state!=S_BATTLE)autopilot(&cars[p],q,p);
#endif
    {static float hT[4];hT[p]-=.02f;if(b.c_right&&hT[p]<=0&&count_<3.2f){hT[p]=.5f;horn(p);}}
    if(state==S_BATTLE){if(sv.rumble&&joypad_get_rumble_supported(port)){BK*c=&bk[p];int on=!c->out&&count_<=0&&(c->spin>0||c->settle>.2f);if(joypad_get_rumble_active(port)!=on)joypad_set_rumble_active(port,on);}continue;}
    if(sv.rumble&&joypad_get_rumble_supported(port)){Car*c=&cars[p];int on=!c->done&&count_<=0&&state==S_RACE&&(c->spin>0||c->settle>.2f||c->shake>.16f||(absf(c->x)>61&&c->air<=0&&c->v>60&&((int)(gt*20)&1)));if(joypad_get_rumble_active(port)!=on)joypad_set_rumble_active(port,on);}
  }
}
int main(void){
#ifdef DEV
  debug_init_isviewer();debug_init_usblog();
#endif
#ifdef FAKE_TV
  __boot_tvtype=FAKE_TV;
#endif
#ifndef NO_DETECT
  detect_console();
#endif
  dfs_init(DFS_DEFAULT_LOCATION);save_init();cheat_init();
  display_init(RESOLUTION_320x240,DEPTH_16_BPP,3,GAMMA_NONE,FILTERS_RESAMPLE);rdpq_init();joypad_init();timer_init();
#ifdef RDPQDBG
  rdpq_debug_start();
#endif
#ifdef DEV_NOMUSIC
  sv.music=0;
#endif
  snd_init();ui_init();render_init();kart_cache_init();apply_video();
#ifdef DEV_UNLOCK
  for(int b=0;b<3;b++){sv.books[b].cleared=15;for(int i=0;i<15;i++)sv.books[b].stars[i]=DEV_UNLOCK;}sv.celebrated=3;
#endif
  for(int i=0;i<40;i++)frand(get_ticks()&255);menu_init();
#ifdef DEV_CK
  ckOn|=DEV_CK;
#endif
#ifdef DEV_SIM
  for(int c=0;c<17;c+=DEV_SIM){extern int mode;course=c;split=0;story=0;mode=M_QUICK;rspq_wait();track_free();track_load(c);simMute=1;float tm=0,best=0,worst=0;int rk=0,coins=0,dr=0,tr=0,sl=0,hp=0;enum{NR=3};
    for(int k=0;k<NR;k++){race_start();introT=0;count_=0;for(int g=0;g<60*240&&!raceOver;g++){pads_[0]=(Pad){0};autopilot(&cars[0],&pads_[0],0);race_update(1/60.f);for(int p=0;p<4;p++)pads_[p].item=0;}
      tm+=cars[0].finishTime/NR;rk+=finishPlace;Run*r=&cars[0].run;coins+=r->total;dr+=r->drifts;tr+=r->tricks;sl+=r->drafts;hp+=r->nhoops;float b=1e9,w=0;for(int i=1;i<NCARS;i++){float t=cars[i].done?cars[i].finishTime:0;if(t){b=minf(b,t);w=maxf(w,t);}}best+=b/NR;worst+=w/NR;}
    debugf("SIM %2d %-16s L=%.0f you %.1f avg place %.1f  rivals %.1f..%.1f coins %d drifts %d tricks %d slip %d hoops %d\n",c,COURSE[c][0],T.L,tm,rk/(float)NR,best,worst,coins/NR,dr/NR,tr/NR,sl/NR,hp/NR);}
  simMute=0;track_free();course=0;debugf("SIM DONE\n");
#endif
#ifdef DEV_STATE
  {extern void go(State);extern int campaign;campaign=DEV_CAMP;go(DEV_STATE);}
#endif
#ifdef DEV_BATTLE
  arena_=DEV_BATTLE;
#ifdef DEV_SPLIT
  split=DEV_SPLIT;
#endif
  state=S_BATTLE;battle_begin();count_=.3f;
#endif
#ifdef DEV_TOUR
  extern State state;course=DEV_TOUR;
#ifdef DEV_SPLIT
  split=DEV_SPLIT;
#endif
  state=S_RACE;race_begin();count_=.3f;int leg=0;
#endif
  while(1){
#ifdef DEV_SWAP
    {static float t;static int k;t+=display_get_delta_time();if(t>4){t=0;k++;split=k%8<4?0:k%4+1;if(split==1)split=2;if(k&1){course=k%16;state=S_RACE;race_begin();}else{arena_=k/2%4;state=S_BATTLE;battle_begin();}count_=.3f;debugf("swap %d: %s split %d heap %d KB of %d\n",k,k&1?"race":"battle",split,mallinfo().uordblks/1024,mallinfo().arena/1024);}}
#endif
#ifdef DEV_TOUR
    if(clock_>DEV_LEGT*(leg+1)){leg++;if(leg==2){leg=0;course++;if(course>15){debugf("TOUR DONE\n");course=0;}race_begin();count_=.3f;}else for(int i=0;i<NCARS;i++){cars[i].s+=T.L*(T.id&1?2.32f:2.45f);cars[i].heading=cars[i].velocity=tangent(cars[i].s);}}
#endif
    float dt=clampf(display_get_delta_time(),.004f,.08f);uint32_t t0=get_ticks();joypad_poll();gt+=dt;if(gt>7200)gt-=7200;frand(1);
    joypad_inputs_t j=joypad_get_inputs(0);joypad_buttons_t jp=joypad_get_buttons_pressed(0);if(j.btn.l&&j.btn.r&&jp.d_up)dbg^=1;
    {static float boot;if(boot<4){boot+=dt;if(j.btn.l&&sv.pal60){sv.pal60=0;apply_video();save_write();}}} // hold L at power-on: back to the standard picture
    int fight=state==S_BATTLE||state==S_BPAUSE||state==S_BEND,racing=state==S_RACE||state==S_PAUSE||state==S_END||state==S_RESULT||state==S_STAND||state==S_REPLAY;
#ifdef DEV_SHORT
    {static int sh;if(state==S_RACE){if(clock_<1)sh=0;else if(!sh){sh=1;for(int i=0;i<NCARS;i++){cars[i].s+=T.L*(DEV_SHORT==3?1.45f:2.8f);if(cars[i].player&&DEV_SHORT==2)cars[i].s+=300;cars[i].lap=DEV_SHORT==3?1:2;cars[i].run.laps[0]=.4f;cars[i].run.laps[1]=.8f;cars[i].heading=cars[i].velocity=tangent(cars[i].s);}earned=5;}}}
#endif
    uint32_t tupd=get_ticks(),thud=0;if(state==S_RACE){pads();int n=(int)ceilf(dt*61);if(n<1)n=1;if(introT>0){int go_=0;for(int p=0;p<humans();p++){joypad_buttons_t b=joypad_get_buttons_pressed(split?seatPort[p]:0);go_|=b.a|b.start;}cine_step(dt);if(go_&&introT>INTRO_SHORT*.45f&&introLen-introT>.3f){introT=minf(introT,INTRO_SHORT*.45f);introLen=introT+5;cine.on=0;}}
      else{for(int k=0;k<n&&!raceOver;k++){race_update(dt/n);for(int p=0;p<4;p++)pads_[p].item=pads_[p].reset=0;}fx_step(dt);if(attract)cine_step(dt);
        if(finT>1.4f&&finT<FIN_LEN){for(int p=0;p<humans();p++){joypad_buttons_t b=joypad_get_buttons_pressed(split?seatPort[p]:0);if(b.a|b.start)finT=maxf(finT,FIN_LEN-.35f);}}}
      if(raceOver&&!attract)race_finished();else if(!raceOver){int ps=0,cl=0;for(int p=0;p<humans();p++){joypad_buttons_t b=joypad_get_buttons_pressed(split?seatPort[p]:0);ps|=b.start;cl|=b.c_left;}if(count_<3.2f&&ps&&introT<=0&&finT<=0&&!attract)menu_pause();if(cl)next_song();}if(attract)demo_step(dt);}
#ifdef DEV_POND
    {static float t=9;static int k=-1;static float mn,hop;BK*c=&bk[0];t+=display_get_delta_time();if(state==S_BATTLE&&t>2.2f){if(k>=0)debugf("pond %s heading %3d: out at %.0f,%.0f  height %.1f  slowest %.0f%s\n",k<12?"west":"east",k%12*30,c->x,c->y,c->z,mn,hop>4?"  (left the ground)":"");k++;t=0;mn=999;hop=0;count_=0;for(int i=1;i<nbk;i++)bk[i].out=i>1;c->x=k<12?385:640;c->y=520;c->z=arena_ground(c->x,c->y);c->heading=c->velocity=c->cam=k%12*TAU/12;c->v=0;c->kx=c->ky=0;c->air=0;c->balloons=3;c->hold=0;for(int i=0;i<A.nBox;i++)boxT[i]=9;bk[1].x=60;bk[1].y=60;bk[1].v=0;}
      if(t>.8f&&c->v<mn)mn=c->v;float h=c->z-arena_ground(c->x,c->y);if(h>hop)hop=h;}
#endif
#ifdef DEV_CAMS
    if(state==S_BATTLE){static const float cm[][3]={DEV_CAMS};static int fr;int k=(fr++/30)%ARR(cm);BK*c=&bk[0];battleClock=5;count_=0;c->x=cm[k][0];c->y=cm[k][1];c->heading=c->velocity=c->cam=cm[k][2];c->z=arena_support(c->x,c->y,arena_ground(c->x,c->y)+40,NULL,NULL);c->noticeLeft=0;}else
#endif
    if(state==S_REPLAY){joypad_buttons_t b=joypad_get_buttons_pressed(0);if(!replay_step(dt)||b.a||b.b||b.start){replay_stop();extern void replay_done(void);replay_done();}}
    if(state==S_BATTLE){pads();int n=(int)ceilf(dt*61);if(n<1)n=1;for(int k=0;k<n&&state==S_BATTLE;k++){battle_update(dt/n);for(int p=0;p<4;p++)pads_[p].item=pads_[p].reset=0;}
      if(state==S_BATTLE){int ps=0,cl=0;for(int p=0;p<humans();p++){joypad_buttons_t b=joypad_get_buttons_pressed(split?seatPort[p]:0);ps|=b.start;cl|=b.c_left;}if(count_<3.2f&&ps&&!battleOver){extern void battle_pause(void);battle_pause();}if(cl)next_song();}}
    tupd=get_ticks()-tupd;(void)tupd;(void)thud;if(state!=S_RACE&&state!=S_BATTLE)for(int p=0;p<4;p++)joypad_set_rumble_active(p,false);
    surface_t*fb=display_get();surface_t*zb=display_get_zbuf();t0=get_ticks();rdpq_attach(fb,zb);kart_cache_frame();gfx_tris=0;
#ifdef DEV_OVER
#define battle_hud(...)
#define battle_shared(...)
#endif
    if(fight){rdpq_clear_z(ZBUF_MAX);int n=humans();for(int p=0;p<n;p++){int w=n>2?160:320,h=n>1?120:240,x=n>2?(p&1)*160:0,y=n>1?(n>2?p>>1:p)*120:0;BK*e=battle_eye(p);battle_view(p,e,x,y,w,h);if(state==S_BATTLE)battle_hud(p,e,x,y,w,h);}battle_shared(dt);if(state==S_BATTLE)arena_card();if(state!=S_BATTLE)menu_overlay(dt);}
    else if(racing){rdpq_clear_z(ZBUF_MAX);if(state==S_RACE&&introT>0){render_world(&cars[0],0,0,320,240);
#ifndef DEV_NOCARD
      cine_card();
#endif
      }else if(split&&state!=S_REPLAY){for(int p=0;p<split;p++){int w=split>2?160:320,x=split>2?(p&1)*160:0,y=(split>2?p>>1:p)*120;render_world(&cars[p],x,y,w,120);if(state==S_RACE)hud(&cars[p],x,y,w,120);}hud_shared(dt);}
      else{render_world(&cars[0],0,0,320,240);uint32_t q=get_ticks();if(state==S_REPLAY)replay_card();else if(attract)demo_card();else if(state==S_RACE)hud(&cars[0],0,0,320,240);thud=get_ticks()-q;}if(state!=S_RACE&&state!=S_REPLAY)menu_overlay(dt);}
    else menu_frame(dt);
    wipe_frame(dt);
    if(dbg){static float f;f+=(dt-f)*.05f;rdpq_set_scissor(0,0,320,240);txt(F_S,C_GREEN,0,16,232,"%.0f fps  cpu %.1f ms  %d tris  RAM %d/%d KB",1/f,cpuMs,gfx_tris,mallinfo().uordblks/1024,get_memory_size()/1024);}
    rdpq_detach_show();{float ms=(uint32_t)(get_ticks()-t0)/46875.f;if(ms<200)cpuMs+=(ms-cpuMs)*.08f;}
#ifdef DEV
    extern uint32_t prof[8];static uint32_t pu,ph;pu+=tupd;ph+=thud;static int fc;if(++fc%60==0){extern int kmiss,kstall;extern uint32_t kticks;debugf("karts: %d loads, %d stalls, %.2f ms\n",kmiss,kstall,TICKS_TO_US(kticks)/1000.f);kmiss=kstall=0;kticks=0;for(int i=0;i<8;i++){debugf("%s%.2f ",(char*[]){"sky ","gnd ","arch ","shad ","bb ","kart ","glow ","mesh "}[i],TICKS_TO_US(prof[i])/60000.f);prof[i]=0;}debugf("upd %.2f hud %.2f\n",TICKS_TO_US(pu)/60000.f,TICKS_TO_US(ph)/60000.f);pu=ph=0;if(fight)debugf("battle %.1f: %d alive, x %.0f y %.0f z %.0f\n",battleClock,bk[0].balloons*100+bk[1].balloons*10+bk[2].balloons,bk[0].x,bk[0].y,bk[0].z);debugf("st %d fps %.1f cpu %.1fms tris %d heap %dKB s=%.0f lap=%d clk=%.1f rank=%d\n",state,display_get_fps(),cpuMs,gfx_tris,mallinfo().uordblks/1024,cars[0].s,cars[0].lap,clock_,race_rank(&cars[0]));}
#endif
    musicDuck=state==S_RACE||state==S_BATTLE?(count_>0?(state==S_RACE&&introT>0?.95f:.25f):battleOver&&state==S_BATTLE?.35f:1):state==S_PAUSE||state==S_BPAUSE?.4f:state==S_BRIEF?.7f:state==S_MATCH?.5f:1;music(scene_song(state));snd_engine(state==S_RACE||state==S_BATTLE||state==S_REPLAY);snd_frame(dt);mixer_try_play();
  }
}
