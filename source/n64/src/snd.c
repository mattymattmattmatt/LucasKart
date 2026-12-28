#include "lk.h"
// channels: 0-1 music (stereo), 2 engine idle, 3 engine race, 4 skid, 5 crowd / off-track, 6..11 effects
static wav64_t*sfx[180];static uint8_t chUse[12];static int curSong=-1,wantSong=-1;static wav64_t*song;static float fade=1,vMus,vFx=1;float musicDuck=1;static int rr=6;
static wav64_t*get(int id){if(!sfx[id]){char p[32];sprintf(p,"rom:/snd/%02d.wav64",id==179?18:id);sfx[id]=wav64_load(p,NULL);}return sfx[id];}
void snd_init(void){audio_init(32000,4);mixer_init(13);/* 12: the nearest rival's engine */mixer_ch_set_limits(12,16,44100,0);mixer_ch_set_limits(0,16,24000,0);for(int i=2;i<12;i++)mixer_ch_set_limits(i,16,44100,0);static const uint8_t w[]={17,18,19,104,107,108,83};for(int i=0;i<ARR(w);i++)get(w[i]);}
int simMute;
static void playp(int id,float vol,float rate,float pan){ // pan: -1 left, 1 right
  if(!sv.fx||id<16||simMute)return;wav64_t*w=get(id);int ch=-1;
  for(int i=6;i<12;i++)if(chUse[i]==id&&mixer_ch_playing(i)){ch=i;mixer_ch_stop(i);break;}
  if(ch<0)for(int i=6;i<12;i++)if(!mixer_ch_playing(i)){ch=i;break;}
  if(ch<0){ch=rr;rr=rr==11?6:rr+1;mixer_ch_stop(ch);}
  chUse[ch]=id;wav64_play(w,ch);mixer_ch_set_freq(ch,w->wave.frequency*clampf(rate,.4f,1.95f));vol=minf(1,vol*vFx*1.08f);mixer_ch_set_vol(ch,vol*minf(1,1-pan),vol*minf(1,1+pan));
}
static void play(int id,float vol,float rate){playp(id,vol,rate,0);}
void fart(void){static int last;int k=irand(5);if(k>=last)k++;last=k;play(130+k,.62f,.88f+frand(.26f));}
// Farts cheat: now and then any effect at all comes out wrong. Never two on top of each other
void snd(int id,float vol,float rate){static float t;if(ck(CK_FARTS)&&id>=16&&absf(gt-t)>.9f&&irand(6)==0){t=gt;fart();return;}play(id,vol,rate);}
// A sound out on the track: quieter with distance and from the side it happens on. Shared screens stay in the middle
void snd_at(float s,float x,int id,float vol,float rate){float pan=0;if(!split){Car*m=&cars[0];float d=gap(s,m->s),q=x-m->x;vol*=clampf(1.15f-absf(d)/260,.12f,1);if(absf(d)>1||absf(q)>1)pan=clampf(q/maxf(26,absf(d)*.6f),-1,1)*.75f;if(pads_[0].back)pan=-pan;}
  if(ck(CK_FARTS)){snd(id,vol,rate);return;}playp(id,vol,rate,pan);}
void horn(int seat){static const uint8_t h[18]={161,164,163,166,162,161,166,165,163,162,161,164,166,165,161,164,164,165};Car*c=&cars[seat];int id=state==S_BATTLE?bk[seat].id:c->id;snd(h[id%18],.42f,id==16?1.3f:.96f+.02f*(id%5));
  if(state==S_RACE&&!c->done)for(int i=0;i<NCARS;i++){Car*o=&cars[i];float d=gap(o->s,c->s);if(!o->player&&d>0&&d<72&&absf(o->x-c->x)<16)o->lane=clampf(o->x+(o->x>c->x?26:-26)*(absf(o->x)>40&&signf(o->x)==signf(o->x-c->x)?-1:1),-46,46);}} // honk and the kart ahead moves over
void music(int id){wantSong=id;}
void snd_frame(float dt){
  static const float mv[4]={0,.30f,.52f,.8f},fv[4]={0,.4f,.7f,1};vMus=mv[sv.music&3];vFx=fv[sv.fx&3];
  if(wantSong!=curSong){fade-=dt*5;if(fade<=0||!song){if(song){mixer_ch_stop(0);rspq_wait();wav64_close(song);song=NULL;}curSong=wantSong;fade=1;if(curSong>=0){char p[32];sprintf(p,"rom:/snd/%02d.wav64",curSong);song=wav64_load(p,NULL);wav64_set_loop(song,true);wav64_play(song,0);}}}
  static float dk=1;dk+=(musicDuck-dk)*minf(1,dt*7);float v=vMus*fade*dk;if(song)mixer_ch_set_vol(0,v,v);
}
static int lon[4],ron;
static void loop(int k,int id,float vol,float rate){int ch=2+k;vol*=vFx;if(vol<.004f){if(lon[k]){mixer_ch_stop(ch);lon[k]=0;}return;}if(lon[k]!=id){if(lon[k])mixer_ch_stop(ch);wav64_t*w=get(id);wav64_set_loop(w,true);wav64_play(w,ch);lon[k]=id;}mixer_ch_set_freq(ch,get(id)->wave.frequency*clampf(rate,.4f,1.95f));mixer_ch_set_vol(ch,minf(1,vol),minf(1,vol));}
void snd_loops_off(void){if(ron){mixer_ch_stop(12);ron=0;}for(int i=0;i<4;i++)if(lon[i]){mixer_ch_stop(2+i);lon[i]=0;}}
static int lastLand=-1;static float passT;
void snd_engine(int racing){ // one engine for everybody: the average of whoever is still racing
  Car*a=&cars[0];int H=humans();
  if(!racing||!sv.fx){snd_loops_off();return;}
  if(state==S_BATTLE){float sp=0;int on=0,thr=0,sk=0,ice=0,air=0,fizz=0;for(int p=0;p<nbk;p++)fizz|=bk[p].can>0;for(int p=0;p<H;p++){BK*c=&bk[p];if(c->out)continue;on++;sp+=absf(c->v);thr|=pads_[p].gas>.05f&&!pads_[p].brake;int i=arena_surf(c->x,c->y)==3;if(c->skid){if(i)ice=1;else sk=1;}air|=c->air;}sp=on?sp/on:0;int gear=sp<63?0:sp<123?1:2;static const float gb[3]={0,45,89};
    int rev=count_>0?thr:air;float f=40+(sp-gb[gear])*.74f+gear*5+(rev?24+8*fm_sinf(14*gt):0),ld=clampf(sp/90+(rev?.35f:0),0,1);loop(0,17,on?.30f*(1-ld):0,.88f+ld*.4f);loop(1,18,on?ld*(thr?.36f:.25f):0,clampf(.58f+f*.006f,.65f,1.52f));loop(2,ice&&!sk?154:19,sk?.38f:ice?.45f:0,.84f+sp*.0015f);loop(3,146,fizz&&!battleOver?.42f:0,1);return;}
  float sp=0;int on=0,thr=0,sk=0;for(int p=0;p<H;p++){Car*c=&cars[p];if(c->done)continue;on++;sp+=c->v;thr|=pads_[p].gas>.05f&&!pads_[p].brake;sk|=c->skidding;}sp=on?sp/on:a->v;int gear=sp<63?0:sp<123?1:sp<174?2:3;static const float gb[4]={0,45,89,123};float rpm=sp-gb[gear];
  int rev=count_>0?thr:a->air>0;float f=40+rpm*.74f+gear*5+(rev?24+8*fm_sinf(14*gt):0)+(a->boost>0?13:0);float age=clock_-a->run.lastCoinAt,pitch=coin_mult(a)*(1+(age<.65f?.035f*fm_expf(-age/.165f):0));
  float ld=clampf(sp/90+(rev?.35f:0),0,1);loop(0,17,.30f*(1-ld),(.88f+ld*.4f)*pitch);loop(1,18,ld*(thr?.36f:.25f),clampf(.58f+f*.006f,.65f,1.52f)*pitch);
  loop(2,19,sk?.38f:0,.84f+sp*.0015f+.065f*minf(1,a->drift));
  // the closest rival's engine, placed left or right, rising as they come at you and falling as they go
  {Car*n=NULL;float bd=175;if(count_<=0&&mode!=M_TT&&(!split||split==2))for(int i=H;i<NCARS;i++){float d=absf(gap(cars[i].s,a->s));if(d<bd&&!(cars[i].done&&cars[i].doneT>8)){bd=d;n=&cars[i];}}
    if(n){wav64_t*w=get(179);if(!ron){wav64_set_loop(w,true);wav64_play(w,12);ron=1;}float d=gap(n->s,a->s),k=1-bd/175,q=n->x-a->x,pan=clampf(q/maxf(22,bd*.7f),-1,1)*.8f*(pads_[0].back?-1:1),dop=1+clampf((a->v-n->v)*(d>0?1:-1)/620,-.16f,.16f),v=.34f*k*k*vFx*(split?.6f:1);static float rv;rv+=(v-rv)*.2f;
      mixer_ch_set_freq(12,w->wave.frequency*clampf((.66f+n->v*.0032f+(n->id%5)*.035f)*dop,.4f,1.9f));mixer_ch_set_vol(12,rv*minf(1,1-pan),rv*minf(1,1+pan));}
    else if(ron){mixer_ch_stop(12);ron=0;}}
  float cd=1e9;for(int p=0;p<H;p++)cd=minf(cd,absf(gap(cars[p].s,0)));float crowd=finT>0?.5f*minf(1,finT*2)*(finishPlace<=3?1:.6f):introT>0?.3f:cd<210?.26f*(1-cd/210):0; // the grandstand at the line
  int gr=count_<=0&&absf(a->x)>61&&a->air<=0&&!a->done;if(gr)loop(3,104,.34f*minf(1,sp/191),.72f+sp/191*.42f);else if(crowd>.02f&&T.id!=14)loop(3,23,crowd,1);else if(T.id==14)loop(3,23,(finT>0?.25f:0)+.30f+(a->cheer>0?.3f:0)+.06f*fm_sinf(gt*4),.98f);else loop(3,104,0,1);
  if(count_>0){lastLand=-1;passT=0;return;}
  int lap=clampi(a->lap,0,2),sec=(int)(fmodp(a->s,T.L)*6/T.L);const int8_t*q=LANDMARK[T.id][lap];if(clock_>3&&lap!=lastLand&&sec==q[0]){lastLand=lap;snd(q[1],q[1]==73?.25f:.42f,.92f+frand(.16f));}
  if(clock_>passT)for(int i=1;i<NCARS;i++){Car*c=&cars[i];if(c->player||c->done||absf(c->s-a->s)>8||absf(c->v-a->v)<25||absf(c->x-a->x)>40)continue;snd_at(c->s,c->x,59,.4f,c->v>a->v?1.25f:.94f);passT=clock_+1.9f;break;}
}
static const char*const TT[12]={"Breakwater Run","Switchback","Runway Lights","Market Rush","Violet Current","One More Straight","Off the Leash","Under the Bonnet","Sunday Drive","Lap of Honour","Back on the Grid","Three Jumpers"};
static const uint8_t SP[NCOURSE][2]={{28,32},{29,33},{30,32},{28,29},{31,29},{32,28},{30,31},{31,28},{29,32},{30,33},{31,30},{28,31},{32,30},{33,32},{33,29},{31,28},{32,39}};static uint8_t visits[NCOURSE];static int opener,sprint_,dial=-1;
void race_songs(void){int v=visits[course]++;int r[3]={course==16?32:course==15?34:course,SP[course][0],SP[course][1]};opener=r[v*2%3];sprint_=r[(v*2+1)%3];dial=-1;}
int battle_song(void){static const uint8_t s[NARENA]={28,29,34,32};return dial>=0?dial:s[arena_];}
void battle_songs(void){dial=-1;}
int race_song(void){if(state==S_REPLAY)return sprint_;if(state==S_BATTLE||state==S_BPAUSE)return battle_song();int last=0;for(int p=0;p<humans();p++)last|=cars[p].lap>=2;return dial>=0?dial:last?sprint_:opener;}
void next_song(void){int c=race_song();c++;if(c==15)c=28;if(c>34)c=0;dial=c;}
const char*song_name(int id){return id<15?COURSE[id][0]:id>=28&&id<40?TT[id-28]:"Main Menu";}
