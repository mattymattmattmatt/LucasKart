#include "lk.h"
Track T;
typedef struct __attribute__((packed)) { char m[4]; float L; uint32_t nP; float ds; uint32_t nR; float cl; uint32_t night,horizon,fog,top,N; float step,org; uint32_t cnt[12]; float laneW,skyoff; } Hdr;
typedef struct __attribute__((packed)) { int16_t x,y,z; uint8_t c,p; } RV;
typedef struct __attribute__((packed)) { int16_t h; uint8_t c,p; } GV;
static void vset(T3DVertPacked*v,int i,int x,int y,int z,uint32_t c,int s,int t){
  int16_t*p=t3d_vertbuffer_get_pos(v,i);p[0]=x;p[1]=y;p[2]=z;*t3d_vertbuffer_get_color(v,i)=c;int16_t*u=t3d_vertbuffer_get_uv(v,i);u[0]=s;u[1]=t;*t3d_vertbuffer_get_norm(v,i)=0;
}
static uint32_t gray(int c){return c<<24|c<<16|c<<8|255;}
#define F(x) ((int)((x)*RS))
Pos pos_at(float s,float x){
  s=fmodp(s,T.L)/T.ds;int i=(int)s;float u=s-i;if(i>=T.nP)i=T.nP-1;int j=i+1;if(j>=T.nP)j=0;PathPt*p=&T.path[i],*q=&T.path[j];
  float a=p->a+wrapa(q->a-p->a)*u,sn,cs;fm_sincosf(a,&sn,&cs);
  return (Pos){p->x+(q->x-p->x)*u-sn*x,p->y+(q->y-p->y)*u+cs*x,a,p->h+(q->h-p->h)*u+(p->sl+(q->sl-p->sl)*u)*x};
}
float tangent(float s){s=fmodp(s,T.L)/T.ds;int i=(int)s;float u=s-i;if(i>=T.nP)i=T.nP-1;int j=i+1;if(j>=T.nP)j=0;return T.path[i].a+wrapa(T.path[j].a-T.path[i].a)*u;}
static void*muc(int n){void*p=memalign(16,n);assertf(p,"out of memory (%d)",n);memset(p,0,n);return p;}
#define WALLN 64
void track_load(int c){
  memset(&T,0,sizeof T);T.id=c;uint8_t*p=T.raw=load_file("track/%d.trk",c);Hdr*h=(Hdr*)p;p+=sizeof(Hdr);
  T.L=h->L;T.nP=h->nP;T.ds=h->ds;T.nR=h->nR;T.cl=h->cl;T.night=h->night;T.horizon=h->horizon;T.fog=color_from_packed32(h->fog);T.top=color_from_packed32(h->top);T.N=h->N;T.step=h->step;T.org=h->org;
  int n[12];memcpy(n,h->cnt,48);T.nRamp=n[0];T.nPad=n[1];T.nCoin=n[2];T.nHoop=n[3];T.nSpan=n[4];T.nShow=n[5];T.nZone=n[6];T.nBox=n[7];T.nScen=n[8];T.nKind=n[9];T.water=n[10];T.laneW=h->laneW;T.skyoff=h->skyoff;
#define TAKE(f,t,k) T.f=(t*)p;p+=sizeof(t)*(k)
  TAKE(path,PathPt,T.nP);TAKE(ramps,SX,T.nRamp);TAKE(pads,SX,T.nPad);TAKE(coins,SX,T.nCoin);TAKE(hoops,SX,T.nHoop);TAKE(spans,SX,T.nSpan);TAKE(shows,Show,T.nShow);TAKE(zones,SX,T.nZone);TAKE(boxes,SX,T.nBox);TAKE(scen,Scen,T.nScen);
  T.mir=ck(CK_MIRROR);T.dark=ck(CK_NIGHT)&&!T.night;
  if(T.dark){T.night=1;T.horizon=4;T.fog=RGB(0x2c3158);T.top=RGB(0x14306b);}
  if(T.mir){ // the world is flipped north to south, so signs and pictures still read the right way round
    for(int i=0;i<T.nP;i++){PathPt*q=&T.path[i];q->y=2048-q->y;q->a=-q->a;q->sl=-q->sl;}SX*l[]={T.ramps,T.pads,T.coins,T.hoops,T.boxes};int m[]={T.nRamp,T.nPad,T.nCoin,T.nHoop,T.nBox};for(int k=0;k<5;k++)for(int i=0;i<m[k];i++)l[k][i].x*=-1;
    for(int i=0;i<T.nShow;i++)T.shows[i].side*=-1;for(int i=0;i<T.nScen;i++){T.scen[i].z=2048-T.scen[i].z;T.scen[i].flip^=1;}}
  T.kinds=(char(*)[12])p;p+=12*T.nKind;
  RV*rv=(RV*)p;p+=sizeof(RV)*(T.nR*2+1)*6;GV*gv=(GV*)p;if(T.mir)for(int i=0;i<(T.nR*2+1)*6;i++)rv[i].z=F(2048)-rv[i].z;
  T.road=load_file("track/%d.road",c);T.terr=load_file("track/%d.terr",c);T.sky=load_file(split>2?"sky/h%d.ci8":"sky/%d.ci8",T.horizon);const char*hd=split>2?"h/":""; // quarter views use half-size pictures
  // road ribbon: 18 vertices per chunk
  T.roadV=muc(T.nR*9*32);T.roadC=muc(T.nR*sizeof(T3DVec3));static const float col[6]={-84,-76,-26,26,76,84};
  for(int k=0;k<T.nR;k++){T3DVertPacked*v=T.roadV+k*9;float cx=0,cy=0,cz=0;
    for(int r=0;r<3;r++)for(int i=0;i<6;i++){RV*q=&rv[(k*2+r)*6+i];vset(v,r*6+i,q->x,q->y,q->z,gray(q->c),(int)((col[i]+84)/168*127*32),(int)(r*7.5f*32));if(r==1&&(i==2||i==3)){cx+=q->x;cy+=q->y;cz+=q->z;}}
    T.roadC[k]=(T3DVec3){{cx/16,cy/16,cz/16}};}
  // terrain: 3x3 vertices per 128-unit tile
  int M=(T.N-1)/2;T.terrV=muc(M*M*5*32);
  for(int ty=0;ty<M;ty++)for(int tx=0;tx<M;tx++){T3DVertPacked*v=T.terrV+(ty*M+tx)*5;
    for(int j=0;j<3;j++)for(int i=0;i<3;i++){int gx=tx*2+i,gy=ty*2+j;GV*q=&gv[gy*T.N+gx];vset(v,j*3+i,F(T.org+gx*T.step),q->h,T.mir?F(2048)-F(T.org+gy*T.step):F(T.org+gy*T.step),gray(q->c),(int)(i*15.5f*32),(int)(j*15.5f*32));}}
  // props
  for(int k=0;k<T.nKind;k++)T.kbb[k]=bb_load("%s%s",hd,T.kinds[k]);int kk=0;for(int i=0;i<T.nScen;i++)while(kk<=T.scen[i].kind)T.kfirst[kk++]=i;while(kk<=T.nKind)T.kfirst[kk++]=T.nScen;
  T.sxz=malloc(T.nScen*4+4);for(int i=0;i<T.nScen;i++){T.sxz[i][0]=(int)T.scen[i].x;T.sxz[i][1]=(int)T.scen[i].z;} // small copy for fast culling
  bool ty[6]={0};for(int i=0;i<T.nShow;i++)ty[T.shows[i].type]=true;
  if(ty[SH_TARGET])T.sTarget=bb_load("%ss%d_target",hd,c);if(ty[SH_SIDE])T.sSide=bb_load("%ss%d_side",hd,c);if(ty[SH_JET])T.sJet=bb_load("%ss%d_jet",hd,c);if(ty[SH_TRAM])T.sTram=bb_load("%ss%d_tram",hd,c);if(ty[SH_WHEEL])T.sWheel=bb_load("%ss%d_wheel",hd,c);
  if(ty[SH_FRAME]&&c!=2&&c!=7)T.sFrame=bb_load("s%d_frame",c);if(T.nSpan)T.sSpan=bb_load("s%d_span",c);T.gantry=bb_load("gantry_%s",T.night?"night":"day");T.hoop=bb_load("%shoopg",hd);T.crate=bb_load("%spick",hd);
  // arches span the road as real 3D quads
  T.archV=muc(40*12*2*32);
  void arch(int which,BB*b,float s,int slot){
    Pos m=pos_at(s,0);T.arch[slot].which=which;T.arch[slot].x=m.x;T.arch[slot].y=m.h;T.arch[slot].z=m.y;int rows=(b->h-1)/(b->ch-1);T3DVertPacked*v=T.archV+slot*24;
    float sn,cs;fm_sincosf(m.a,&sn,&cs);PathPt*pp=&T.path[(int)(fmodp(s,T.L)/T.ds)%T.nP];
    for(int hf=0;hf<2;hf++)for(int r=0;r<rows;r++)for(int q=0;q<4;q++){float u=hf?((q&1)?b->x1:0):((q&1)?0:b->x0);float y=b->y1-(b->y1-b->y0)*(r+(q>>1))/rows;
      vset(v,(hf*rows+r)*4+q,F(m.x-sn*u),F(m.h+pp->sl*u+y),F(m.y+cs*u),0xFFFFFFFF,(q&1)*63*32,(q>>1)*31*32);}
  }
  int na=0;arch(2,T.gantry,0,na++);for(int i=0;i<T.nSpan;i++)arch(1,T.sSpan,T.spans[i].s,na++);if(T.sFrame)for(int i=0;i<T.nShow&&na<40;i++)if(T.shows[i].type==SH_FRAME)arch(0,T.sFrame,T.shows[i].s,na++);T.nArch=na;
  // ramps (12 verts each) then boost pads (12 verts each)
  T.propV=muc((T.nRamp*8+T.nPad*6)*32);
  for(int i=0;i<T.nRamp;i++){T3DVertPacked*v=T.propV+i*8;float s0=T.ramps[i].s-18,x0=T.ramps[i].x;
    const uint32_t red=0xF2503FFF,yel=0xFFE977FF,drk=0x3A1C33FF;
    void P(int k,float s,float x,float y,uint32_t c){Pos q=pos_at(s0+s,x0+x);vset(v,k,F(q.x),F(q.h+y),F(q.y),c,0,0);}
    P(0,0,-23,.4f,red);P(1,0,23,.4f,red);P(2,36,-23,9,red);P(3,36,23,9,red); P(4,36,-23,-3,drk);P(5,36,23,-3,drk);P(6,0,-23,-2,drk);P(7,0,23,-2,drk);
    for(int k=0;k<2;k++){float b=6+k*13;P(8+k*4,b,-14,b*.24f+2.4f,yel);P(9+k*4,b+9,0,(b+9)*.24f+2.4f,yel);P(10+k*4,b,14,b*.24f+2.4f,yel);P(11+k*4,b+4,0,(b+4)*.24f+2.4f,yel);}
  }
  for(int i=0;i<T.nPad;i++){T3DVertPacked*v=T.propV+T.nRamp*8+i*6;for(int k=0;k<3;k++){float b=-12+k*8;void P(int q,float s,float x){Pos r=pos_at(T.pads[i].s+s,T.pads[i].x+x);vset(v,k*4+q,F(r.x),F(r.h+1.0f),F(r.y),0xFFFFFFFF,0,0);}
    P(0,b,-12);P(1,b+9,0);P(2,b,12);P(3,b+3.5f,0);}}
  if(c==14){T.stadium=load_file("sky/stadium.ci8");T.wallV=muc(WALLN*2*32);
    for(int i=0;i<WALLN;i++){for(int k=0;k<4;k++){float an=(i+(k&1))*TAU/WALLN;// matches bowl(): u = atan2(-y,-x)
        float x=1024-690*fm_cosf(an),y=1024-916*fm_sinf(an);vset(T.wallV+i*2,k,F(x),F((k>>1)?-3:176),F(y),(k>>1)?0xD8E0FFFF:0xFFFFFFFF,(k&1)*31*32,(k>>1)*63*32);}}}
  T.map=load_file("track/%d.map",c);if(T.mir){for(int y=0;y<32;y++)for(int x=0;x<64;x++){uint8_t*a=&T.map[y*64+x],*b=&T.map[(63-y)*64+x],t=*a;*a=*b;*b=t;}data_cache_hit_writeback(T.map,4096);}
  data_cache_hit_writeback(T.roadV,T.nR*9*32);data_cache_hit_writeback(T.terrV,M*M*5*32);data_cache_hit_writeback(T.archV,40*24*32);data_cache_hit_writeback(T.propV,(T.nRamp*8+T.nPad*6)*32);if(T.wallV)data_cache_hit_writeback(T.wallV,WALLN*2*32);
  extern void ground_record(void);ground_record();
}
void track_free(void){
  if(!T.raw)return;rspq_wait();
  for(int i=0;i<T.nR*2;i++)rspq_block_free(T.bRoad[i]);for(int i=0;i<257;i++)rspq_block_free(T.bTerr[i]);free(T.bRoad);free(T.bTerr);
  void*l[]={T.map,T.raw,T.road,T.terr,T.sky,T.stadium,T.roadV,T.roadC,T.terrV,T.wallV,T.archV,T.propV,T.sTarget,T.sSide,T.sJet,T.sTram,T.sWheel,T.sFrame,T.sSpan,T.gantry,T.hoop,T.crate,T.sxz};
  for(int i=0;i<ARR(l);i++)if(l[i])free(l[i]);for(int i=0;i<T.nKind;i++)free(T.kbb[i]);memset(&T,0,sizeof T);
}
