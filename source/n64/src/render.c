#include "lk.h"
int gfx_tris;uint32_t prof[8];
#ifdef DEV
#ifdef PSYNC
#define SY rspq_wait();
#else
#define SY
#endif
#define PR(i) {SY uint32_t t_=get_ticks();prof[i]+=t_-pt;pt=t_;}
#else
#define PR(i)
#endif
static T3DViewport vp[4]; static T3DMat4FP*mId; static uint8_t*noise;
static float FX,FY,CX,CY,za,zb,camx,camy,camz,cdx,cdy,cpitch,cps,cpc,FAR_; static int VX,VY,VW,VH,fbi;
static float slopeF[4],camH[4],fovK[4],swing[4],viewS,fovMul=1; static Car*prevMe[4];
int in_view(float x,float y,float far,float r){float mx=x-camx,my=y-camy,z=mx*cdx+my*cdy;return z>-r&&z<far&&absf(my*cdx-mx*cdy)<z*VW*.5f/FX+r*2;}
void render_init(void){
  t3d_init((T3DInitParams){0}); for(int i=0;i<4;i++)vp[i]=t3d_viewport_create_buffered(4);
  mId=malloc_uncached(sizeof(T3DMat4FP));t3d_mat4fp_from_srt_euler(mId,(float[3]){1/RS,1/RS,1/RS},(float[3]){0,0,0},(float[3]){0,0,0});
  noise=load_file("track/noise.bin");
}
// world -> screen. returns view depth
static inline float proj(float x,float h,float y,float*sx,float*sy){
  float dx=x-camx,dy=y-camy,dh=h-camz,f=dx*cdx+dy*cdy,r=dy*cdx-dx*cdy;
  float z=f*cpc-dh*cps,u=f*cps+dh*cpc; if(z<4){*sx=*sy=-999;return z;} float iz=1/z;*sx=CX+r*iz*FX;*sy=CY-u*iz*FY;return z;
}
static inline int zval(float z,float bias){z-=bias;if(z<13)z=13;float n=za+zb/z;int v=(int)((n*.5f+.5f)*32767);return v<0?0:v>32766?32766:v;}
static inline int hazef(float z){float f=(z-FAR_*.42f)/(FAR_*.62f);return f<=0?0:f>.86f?219:(int)(f*255);}
static void camera(Car*me,int split_){
  fovMul=1;viewS=me->s;if(cine.on){camx=cine.x;camy=cine.y;camz=cine.z;cdx=fm_cosf(cine.a);cdy=fm_sinf(cine.a);cpitch=cine.p;fm_sincosf(cpitch,&cps,&cpc);fovMul=cine.fov;viewS=cine.s;prevMe[me->player-1]=NULL;return;}
  int w=me->player-1,q=VW<200,rear=pads_[w].back&&!me->done&&introT<=0;float oa,u=cine_orbit(me,&oa),live=1-u;
  if(prevMe[w]!=me){fovK[w]=swing[w]=0;}
  fovK[w]+=((me->boost>0&&!me->spin?1:me->draft*.35f)*live-fovK[w])*(me->boost>0?.16f:.07f);swing[w]+=((me->slide?me->slide*.13f:me->wheel*.035f*minf(1,me->v/90))*live-swing[w])*.09f;fovMul=1+.115f*fovK[w];
  float a=cam_angle(me)+oa+(rear?PI_:swing[w])+(me->shake>0?.011f*me->shake*fm_sinf(gt*61):0);cdx=fm_cosf(a);cdy=fm_sinf(a);
  Pos p=pos_at(me->s,me->x);float back=(q?47:split_?44:48)*live+(introT>0?58:q?40:46)*u-3*fovK[w];Pos ahead=pos_at(me->s+90,me->x*.5f);
  float co=fm_cosf(oa+(rear?PI_:0)),gnd=maxf(pos_at(me->s-co*back,clampf(me->x-fm_sinf(oa)*back,-90,90)).h,rear?-99:pos_at(me->s-42*co,me->x).h);
  float sl=clampf((ahead.h-p.h)/90,-.3f,.3f);
  if(prevMe[w]!=me||(count_>3.3f&&introT<=0)){slopeF[w]=sl;camH[w]=p.h;prevMe[w]=me;}
  float k=.11f;slopeF[w]+=(sl-slopeF[w])*k;camH[w]+=(p.h-camH[w])*.35f;float sf=slopeF[w]*live*(rear?-1:1);
  camx=p.x-back*cdx;camy=p.y-back*cdy;float hh=(q?34:split_?31:35.5f)*live+17*u;camz=camH[w]+hh-sf*back*.55f;camz=maxf(camz,gnd+20*live+8*u);if(u>.05f&&introT<=0){extern float ramp_lift(float s,float x);camz+=u*ramp_lift(me->s-co*back,me->x-fm_sinf(oa)*back);}if(me->shake>0)camz+=2.3f*me->shake*fm_sinf(gt*83);
  cpitch=(q?.29f:split_?.24f:.305f)*live+.15f*u-sf*.8f;fm_sincosf(cpitch,&cps,&cpc);
}
float rain_now(void);
// weather and light follow total race distance, exactly like the original
static float wRain,wCloud,wSet,wGust;static uint8_t tint[3],gtint[3];static color_t fogc;
float rain_now(void){return wRain;}
static float fr_(float x,float a,float b){x=clampf((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static void weather(void){
  float d=cars[0].s;for(int i=1;i<humans();i++)d=maxf(d,cars[i].s);float p=clampf(d/(3*T.L),0,1);int c=T.id,sh=c==0||c==2||c==3||c==7||c==12;
  wCloud=sh?fr_(p,.12f,.39f)*(1-fr_(p,.55f,.84f)):0;wRain=sh?fr_(p,.22f,.45f)*(1-fr_(p,.55f,.77f)):0;wGust=(c==4||c==8)?fr_(p,.16f,.48f)*(1-.52f*fr_(p,.71f,.99f)):0;
  float day=fr_(p,.04f,.98f);int dusk=c==6||c==10||c==13;wSet=T.night?0:(dusk?.5f+.3f*day:.75f*day)*(1-.82f*wCloud);
  static const float su[3]={0,.17f,.34f},cl[3]={.36f,.28f,.18f};for(int i=0;i<3;i++){tint[i]=(int)(255*(1-wSet*su[i])*(1-wCloud*cl[i]));static const float nt[3]={.40f,.45f,.72f};gtint[i]=T.dark?tint[i]*nt[i]:tint[i];}
  fogc=RGBA32(T.fog.r+(int)((236-T.fog.r)*wSet*.30f*(T.fog.r<236)),T.fog.g+(int)((150-T.fog.g)*wSet*.30f),T.fog.b+(int)((120-T.fog.b)*wSet*.30f),255);
  if(wCloud>0)fogc=RGBA32(fogc.r+(int)((128-fogc.r)*wCloud*.5f),fogc.g+(int)((146-fogc.g)*wCloud*.5f),fogc.b+(int)((166-fogc.b)*wCloud*.5f),255);
}
static void rain_draw(float yaw){
  if(wRain<=0&&wGust<=0)return;ui_mode();float hs=VH/240.f;
  if(wRain>0)for(int i=0;i<54;i++){float on=.68f*fmodp(i*.617f,1),w=fr_(wRain,on,on+.32f);if(w<=0)continue;float u=fmodp(clock_*(1.3f+i%3*.22f)+i*.387f,1),x=fmodp(i*46.5f+clock_*15-yaw*40+640,340)-10,y=250*u-9;rectc(VX+x,VY+y*hs,1,5+i%5,RGBA32(223,239,255,(int)(w*125)));}
  if(wGust>0)for(int j=0;j<24;j++){float x=fmodp(71*j-clock_*31-fm_sinf(clock_+j)*11+6400,335)-13,u=fmodp(8.5f*j+clock_*19,110)/110,y=u*150+fm_sinf(j*7+clock_*3)*5;rectc(VX+x,VY+y*hs,3,1+absf(fm_sinf(clock_*5+j))*2,j&1?RGBA32(255,189,221,(int)(wGust*220)):RGBA32(255,242,240,(int)(wGust*220)));}
}
static void sky_draw(void){
  float a=atan2f(cdy,cdx);float hy=CY-FY*tanf(cpitch);
  ui_mode();rdpq_mode_blender(0);rdpq_set_scissor(VX,VY,VX+VW,VY+VH);rectc(VX,VY,VW,VH,T.id==14?RGB(0x141a48):T.top);if(T.id==14){for(int i=0;i<26;i++){float x=fmodp(i*97.3f-a*160,420)-50;rectc(x,VY+fmodp(i*31.7f,60),1+(i%5==0),1+(i%5==0),RGB(0x9fb0ea));}return;}
  CI8*s=T.sky;rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_combiner(RDPQ_COMBINER_TEX_FLAT);rdpq_set_prim_color(RGBA32(tint[0],tint[1],tint[2],255));rdpq_tex_upload_tlut(s->pal,0,256);
  float sc=VW<200?.66f:VH<200?.8f:1.18f,off=fmodp(a/TAU*1024+T.skyoff*1024,1024);int c0=(int)off/32;float x=VX-(off-c0*32)*sc,top=hy-95*sc;
  if(s->w==512){float w=64*sc,y1=top+96*sc;x-=(c0&1)*32*sc;for(int c=c0>>1;x<VX+VW;c++,x+=w){int k=c&15;surface_t su=surface_make(s->px+k*32,FMT_CI8,k==15?32:40,48,512);rdpq_tex_upload(TILE0,&su,NULL);__rdpq_texture_rectangle_scaled_fx(TILE0,(int)(x*4),(int)(top*4),(int)((x+w)*4),(int)(y1*4),0,0,32*32,47*32);}}
  else for(;x<VX+VW;c0++,x+=32*sc){int c=c0&31,w=c==31?32:40;for(int r=0;r<3;r++){float y0=top+r*32*sc,y1=y0+32*sc;if(y1<VY)continue;int h=r==2?32:33;surface_t su=surface_make(s->px+r*32*1024+c*32,FMT_CI8,w,h,1024);rdpq_tex_upload(TILE0,&su,NULL);__rdpq_texture_rectangle_scaled_fx(TILE0,(int)(x*4),(int)(y0*4),(int)((x+32*sc)*4),(int)(y1*4),0,0,32*32,32*32);}}
  ui_mode();rdpq_mode_blender(0);rectc(VX,hy-1,VW,T.id==16?VH:VH<200?16:30,fogc);
}
static void ground_mode(void){
  rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_persp(true);rdpq_mode_zbuf(true,true);rdpq_mode_dithering(DITHER_SQUARE_SQUARE);
  rdpq_mode_combiner(RDPQ_COMBINER2((TEX0,0,TEX1,0),(0,0,0,1),(COMBINED,0,SHADE,0),(0,0,0,1)));rdpq_mode_fog(RDPQ_FOG_STANDARD);rdpq_set_fog_color(fogc);
  t3d_light_set_ambient((uint8_t[4]){gtint[0],gtint[1],gtint[2],255});t3d_light_set_count(0);t3d_state_set_drawflags(T3D_FLAG_SHADED|T3D_FLAG_TEXTURED|T3D_FLAG_DEPTH);
  t3d_fog_set_range(FAR_*.38f,FAR_*1.0f);t3d_fog_set_enabled(true);
  rdpq_tex_upload_tlut((uint16_t*)noise,16,16);
#ifdef GTEST
  rdpq_mode_fog(0);
  if(GTEST==1)rdpq_mode_combiner(RDPQ_COMBINER2((0,0,0,TEX0),(0,0,0,1),(0,0,0,COMBINED),(0,0,0,1)));
  if(GTEST==2)rdpq_mode_combiner(RDPQ_COMBINER2((0,0,0,TEX1),(0,0,0,1),(0,0,0,COMBINED),(0,0,0,1)));
  if(GTEST==3)rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,SHADE),(0,0,0,1)));
  if(GTEST==4)rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,TEX0),(0,0,0,1)));
#endif
}
static void noise_tile(int kind,int ls,int lt,float sx,float sy){surface_t n=surface_make(noise+32+kind*512,FMT_CI4,32,32,16);
  rdpq_tex_upload(TILE0,&n,&(rdpq_texparms_t){.tmem_addr=1024,.palette=1,.s={.scale_log=ls,.repeats=REPEAT_INFINITE,.translate=sx},.t={.scale_log=lt,.repeats=REPEAT_INFINITE,.translate=sy}});}
// Raw RDP loads: going through rdpq would swap RSP microcode twice per tile.
extern void __rdpq_write8_syncchange(uint32_t,uint32_t,uint32_t,uint32_t);
static void teximg(const void*p,int w){__rdpq_write8_syncchange(0x3D,((uint32_t)FMT_RGBA16&0x1F)<<19|(w-1),PhysicalAddr(p),0);}
static void load_pal(const void*p){teximg(p,256);rdpq_set_tile(TILE7,FMT_I4,0x800,256+8,NULL);rdpq_load_tlut_raw(TILE7,0,16);}
static void load_ci4(const void*p,int w,int h,int shift){teximg(p,w/4);rdpq_set_tile(TILE2,FMT_RGBA16,0,0,NULL);rdpq_load_block(TILE2,0,0,w*h/4,w/2);rdpq_tileparms_t tp={0};tp.s.clamp=tp.t.clamp=true;tp.s.shift=tp.t.shift=shift;rdpq_set_tile(TILE1,FMT_CI4,0,w/2,&tp);rdpq_set_tile_size(TILE1,0,0,w,h);}
static rspq_block_t*bTri[4];
#define SYNCS {rdpq_sync_pipe();rdpq_sync_load();rdpq_sync_tile();}
static void tri4(int a,int b,int c,int d){t3d_tri_draw(a,b,c);t3d_tri_draw(b,d,c);}
static void tri_blocks(void){
  if(!bTri[0]){
    rspq_block_begin();for(int r=0;r<2;r++)for(int i=0;i<5;i++)tri4(r*6+i,r*6+i+1,r*6+i+6,r*6+i+7);t3d_tri_sync();bTri[0]=rspq_block_end();
    rspq_block_begin();tri4(0,1,12,13);tri4(1,4,13,16);tri4(4,5,16,17);t3d_tri_sync();bTri[1]=rspq_block_end();
    rspq_block_begin();for(int r=0;r<2;r++)for(int i=0;i<2;i++){int a=r*3+i;if((r+i)&1)tri4(a,a+1,a+3,a+4);else{t3d_tri_draw(a,a+1,a+4);t3d_tri_draw(a,a+4,a+3);}}t3d_tri_sync();bTri[2]=rspq_block_end();
    rspq_block_begin();tri4(0,2,6,8);t3d_tri_sync();bTri[3]=rspq_block_end();}
}
void ground_record(void){ // one small block per tile holding only its palette and texture load
  T.bRoad=malloc(T.nR*2*sizeof(void*));T.bTerr=malloc(257*sizeof(void*));
  for(int k=0;k<T.nR;k++)for(int l=0;l<2;l++){uint8_t*t=(uint8_t*)T.road+k*1312;rspq_block_begin();SYNCS;load_pal(t);if(!l)load_ci4(t+32,128,16,0);else load_ci4(t+32+1024,64,8,1);T.bRoad[k*2+l]=rspq_block_end();}
  for(int id=0;id<257;id++){uint8_t*t=(uint8_t*)T.terr+id*544;rspq_block_begin();SYNCS;load_pal(t);load_ci4(t+32,32,32,0);T.bTerr[id]=rspq_block_end();}
  tri_blocks();
}
static void ground(void){
  ground_mode();
  // --- terrain
  int M=(T.N-1)/2;float tw=T.step*2;noise_tile(0,-2,-2,T.water?fmodp(gt*5,32):0,T.water?fmodp(gt*3,32):0);
  float ex[5],ey[5];ex[0]=camx;ey[0]=camy;float side=FAR_*(VW*.5f/FX)*1.05f;for(int i=0;i<2;i++){float sg=i?1:-1;ex[1+i]=camx+cdx*FAR_-cdy*side*sg;ey[1+i]=camy+cdy*FAR_+cdx*side*sg;}
  float x0=minf(ex[0],minf(ex[1],ex[2])),x1=maxf(ex[0],maxf(ex[1],ex[2])),y0=minf(ey[0],minf(ey[1],ey[2])),y1=maxf(ey[0],maxf(ey[1],ey[2]));
  int tx0=clampi((int)((x0-T.org)/tw),0,M-1),tx1=clampi((int)((x1-T.org)/tw),0,M-1),ty0=clampi((int)((y0-T.org)/tw),0,M-1),ty1=clampi((int)((y1-T.org)/tw),0,M-1);
  float ratio=VW*.5f/FX,sec=sqrtf(1+ratio*ratio);int o0=(int)(-T.org/tw),last=-1;float below=T.id==16?camz*.6f:0; // looking down from a height, the view is wider at ground level
  for(int ty=ty0;ty<=ty1;ty++)for(int tx=tx0;tx<=tx1;tx++){
    float mx=T.org+(tx+.5f)*tw-camx,my=T.org+(ty+.5f)*tw-camy,z=mx*cdx+my*cdy,l=absf(my*cdx-mx*cdy);if(z<-92||z>FAR_+70||l-(z+below)*ratio>92*sec)continue;
    if(T.id==14){float ux=(mx+camx-1024)/690,uy=(my+camy-1024)/916;if(ux*ux+uy*uy>1.35f)continue;}
    int ry=T.mir?M-1-ty:ty,ix=tx-o0,iy=ry-o0,id=(ix<0||iy<0||ix>15||iy>15)?256:iy*16+ix,lo=z>(VW<200?170:300);if(id!=last){rspq_block_run(T.bTerr[id]);last=id;}
    t3d_vert_load(T.terrV+(ry*M+tx)*5,0,10);rspq_block_run(bTri[2+lo]);gfx_tris+=lo?2:8;
  }
  // --- road
  noise_tile(1,-1,-2,0,0);
  for(int k=0;k<T.nR;k++){T3DVec3*c=&T.roadC[k];float mx=c->v[0]-camx,my=c->v[2]-camy,z=mx*cdx+my*cdy,l=absf(my*cdx-mx*cdy);if(z<-88||z>FAR_+30||l-z*ratio>90*sec)continue;
    int lo=z>(VW<200?200:330);rspq_block_run(T.bRoad[k*2+lo]);t3d_vert_load(T.roadV+k*9,0,18);rspq_block_run(bTri[lo]);gfx_tris+=lo?6:20;}
  if(T.id==14){CI8*w=T.stadium;rdpq_mode_combiner(RDPQ_COMBINER_TEX_SHADE);rdpq_mode_fog(0);t3d_fog_set_enabled(false);rdpq_tex_upload_tlut(w->pal,0,256);
    for(int i=0;i<64;i++){float an=(i+.5f)*TAU/64;float mx=1024-690*fm_cosf(an)-camx,my=1024-916*fm_sinf(an)-camy,z=mx*cdx+my*cdy,l=absf(my*cdx-mx*cdy);if(z<-40||l-z*ratio>70*sec)continue;
      surface_t s=surface_make(w->px+i*2048,FMT_CI8,32,64,32);SYNCS;rdpq_tex_upload(TILE0,&s,NULL);t3d_vert_load(T.wallV+i*2,0,4);t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_sync();gfx_tris+=2;}}
}
static void solids(void){ // ramps and boost pads
  if(T.dark)t3d_light_set_ambient((uint8_t[4]){190,190,215,255});
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((SHADE,0,PRIM,0),(0,0,0,1)));rdpq_mode_zbuf(true,true);rdpq_set_prim_color(RGBA32(255,255,255,255));t3d_fog_set_enabled(false);t3d_state_set_drawflags(T3D_FLAG_SHADED|T3D_FLAG_DEPTH);
  for(int i=0;i<T.nRamp;i++){Pos p=pos_at(T.ramps[i].s,0);float mx=p.x-camx,my=p.y-camy,z=mx*cdx+my*cdy;if(z<-20||z>FAR_*.8f)continue;t3d_vert_load(T.propV+i*8,0,16);
    t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_draw(2,3,4);t3d_tri_draw(3,5,4);t3d_tri_draw(0,2,6);t3d_tri_draw(2,4,6);t3d_tri_draw(1,7,3);t3d_tri_draw(3,7,5);for(int k=0;k<2;k++){int b=8+k*4;t3d_tri_draw(b,b+1,b+3);t3d_tri_draw(b+1,b+2,b+3);}t3d_tri_sync();gfx_tris+=12;}
  int vis[16],n=0;for(int i=0;i<T.nPad&&n<16;i++){Pos p=pos_at(T.pads[i].s,0);float mx=p.x-camx,my=p.y-camy,z=mx*cdx+my*cdy;if(z>-20&&z<FAR_*.7f)vis[n++]=i;}
  if(n)for(int k=0;k<3;k++){float u=fmodp(gt*2.6f-k*.33f,1);int v=(int)(255*(1-u));rdpq_set_prim_color(RGBA32(90+v*165/255,255,240,255));for(int j=0;j<n;j++){t3d_vert_load(T.propV+T.nRamp*8+vis[j]*6+k*2,0,4);t3d_tri_draw(0,1,3);t3d_tri_draw(1,2,3);t3d_tri_sync();gfx_tris+=2;}}
}
static void arches(void){
  rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_persp(true);rdpq_mode_alphacompare(110);rdpq_mode_zbuf(true,true);rdpq_mode_combiner(RDPQ_COMBINER1((ENV,TEX0,PRIM_ALPHA,TEX0),(0,0,0,TEX0)));rdpq_set_env_color(fogc);
  t3d_state_set_drawflags(T3D_FLAG_TEXTURED|T3D_FLAG_DEPTH);BB*bs[3]={T.sFrame,T.sSpan,T.gantry};
  for(int w=0;w<3;w++){BB*b=bs[w];if(!b)continue;int vis[40],n=0;for(int i=0;i<T.nArch;i++)if(T.arch[i].which==w){float mx=T.arch[i].x-camx,my=T.arch[i].z-camy,z=mx*cdx+my*cdy,l=absf(my*cdx-mx*cdy);if(z>-60&&z<FAR_&&l<z*VW*.5f/FX+110)vis[n++]=i;}
    if(!n)continue;SYNCS;bb_begin(b);int rows=(b->h-1)/(b->ch-1),st=bb_stride(b);int fr=b->frames>=4?((int)(gt*2)&1)*2:0;
    for(int h=0;h<2;h++)for(int r=0;r<rows;r++){surface_t s=surface_make(b->px+(fr+h)*st+r*31*64,FMT_CI8,64,32,64);SYNCS;rdpq_tex_upload(TILE0,&s,NULL);
      for(int j=0;j<n;j++){int i=vis[j];float mx=T.arch[i].x-camx,my=T.arch[i].z-camy;int hz=hazef(mx*cdx+my*cdy);if(T.dark&&w<2&&hz<80)hz=80;rdpq_set_prim_color(RGBA32(255,255,255,hz));t3d_vert_load(T.archV+i*24+(h*rows+r)*2,0,4);t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_sync();gfx_tris+=2;}}}
}
static Inst il[160];static int hzMin; // Night Race: scenery fades towards the dark
static int add(int n,float wx,float wh,float wy,float scale,float bias,int frame,int flip){
  float sx,sy,z=proj(wx,wh,wy,&sx,&sy);if(z<16||z>FAR_||n>=160)return n;Inst*q=&il[n];q->k=FY/z*scale;if(sx<VX-160||sx>VX+VW+160)return n;q->sx=sx;q->sy=sy;q->z=zval(z,bias);q->haze=hazef(z);if(q->haze<hzMin)q->haze=hzMin;q->frame=frame;q->flip=flip;return n+1;
}
static void glow_mode(sprite_t*s){
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,PRIM),(TEX0,0,PRIM,0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_zbuf(true,false);rdpq_mode_zoverride(true,0,0);
  surface_t g=sprite_get_pixels(s);rdpq_tex_upload(TILE0,&g,NULL);
}
static void blob(float x,float y,float w,float h,int z,color_t c){if(x+w<VX||x-w>VX+VW)return;rdpq_set_prim_color(c);rdpq_set_prim_depth_raw(z,0);__rdpq_texture_rectangle_scaled_fx(TILE0,(int)((x-w)*4),(int)((y-h)*4),(int)((x+w)*4),(int)((y+h)*4),0,0,31*32,31*32);}
static const uint8_t PW[25]={14,18,10,14,14,14,16,8,14,15,15,14,15,14,14,14,14,16,14,25,14,14,14,14,17};
void render_world(Car*me,int vx,int vy,int vw,int vh){
  int sp=vh<200;VX=vx;VY=vy;VW=vw;VH=vh;fbi=(fbi+1)&3;T3DViewport*v=&vp[me->player-1];int q4=vw<200;clipL=vx;clipR=vx+vw;clipT=vy;clipB=vy+vh;
  FAR_=q4?540:sp?620:860;if(T.id==14)FAR_=q4?1000:sp?1100:1700;if(T.id==16)FAR_=q4?620:sp?760:1050;camera(me,sp);
  float fovy=(q4?1.2f:sp?.98f:1.33f)*fovMul;FY=vh*.5f/tanf(fovy*.5f);FX=FY;CX=vx+vw*.5f;CY=vy+vh*.5f;float nr=12,fr=FAR_+90;za=(fr+nr)/(fr-nr);zb=-2*fr*nr/(fr-nr);
  t3d_viewport_set_area(v,vx,vy,vw,vh);t3d_viewport_set_projection(v,fovy,nr,fr);T3DVec3 eye={{camx,camz,camy}},at={{camx+cdx*cpc*50,camz-cps*50,camy+cdy*cpc*50}},up={{0,1,0}};t3d_viewport_look_at(v,&eye,&at,&up);
  uint32_t pt=get_ticks();(void)pt;weather();sky_draw();PR(0);t3d_frame_start();t3d_viewport_attach(v);t3d_matrix_push(mId);
  ground();PR(1);skid_draw();solids();arches();t3d_matrix_pop(1);PR(2);
  rdpq_set_scissor(vx,vy,vx+vw,vy+vh);
  // --- shadows
  glow_mode(spShadow);Pos cp[NCARS];float cz[NCARS],cxs[NCARS],cys[NCARS];
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];cz[i]=-1;if(c->done&&c!=me&&c->doneT>8)continue;cp[i]=pos_at(c->s,c->x);cz[i]=proj(cp[i].x,cp[i].h,cp[i].y,&cxs[i],&cys[i]);if(c!=me&&(cz[i]<22||cz[i]>FAR_)){cz[i]=-1;continue;}
    float k=FY/cz[i]*kart_k(c),lf=minf(jump_h(c),1.4f);blob(cxs[i],cys[i]-1.2f*k,8.6f*k*(1-lf*.25f),3.1f*k,zval(cz[i],9),RGBA32(8,8,24,(int)(185*(1-lf*.5f))));}
  for(int i=0;i<T.nCoin;i++)if(!(me->run.coins>>i&1)&&absf(gap(T.coins[i].s,viewS))<330){Pos p=pos_at(T.coins[i].s,T.coins[i].x+(me->x-T.coins[i].x)*me->run.pull[i]);float sx,sy,z=proj(p.x,p.h,p.y,&sx,&sy);if(z>16){float k=FY/z;blob(sx,sy,4.4f*k,1.4f*k,zval(z,5),RGBA32(12,14,40,120));}}
  for(int i=0;i<48;i++)if(shots[i].on&&shots[i].id!=19&&absf(gap(shots[i].s,viewS))<400){Pos p=pos_at(shots[i].s,shots[i].x);float sx,sy,z=proj(p.x,p.h,p.y,&sx,&sy);if(z>16){float k=FY/z;blob(sx,sy,6*k,1.8f*k,zval(z,5),RGBA32(8,10,36,130));}}
  PR(3);// --- cutouts
  bb_mode(fogc);int n;hzMin=T.dark?118:0;
  const int16_t(*xz)[2]=(const int16_t(*)[2])T.sxz;const float ccx=camx,ccy=camy,cx_=cdx,cy_=cdy,fr_=FAR_,rt=vw*.5f/FX;
  for(int k=0;k<T.nKind;k++){n=0;for(int i=T.kfirst[k],e=T.kfirst[k+1];i<e;i++){float mx=xz[i][0]-ccx,my=xz[i][1]-ccy,z=mx*cx_+my*cy_;if(z<19||z>fr_||absf(my*cx_-mx*cy_)>z*rt+90)continue;Scen*o=&T.scen[i];n=add(n,o->x,o->y,o->z,o->h,1,0,o->flip);}bb_draw(T.kbb[k],il,n);}
  hzMin=T.dark?40:0;// attractions
  struct{int t;BB*b;}st[]={{SH_SIDE,T.sSide},{SH_TARGET,T.sTarget},{SH_JET,T.sJet},{SH_TRAM,T.sTram},{SH_WHEEL,T.sWheel}};
  for(int q=0;q<5;q++)if(st[q].b){n=0;for(int i=0;i<T.nShow;i++){Show*o=&T.shows[i];if(o->type!=st[q].t)continue;float d=gap(o->s,viewS);if(d>700||d<-40||(o->type==SH_TARGET&&d<-4))continue;
      float lane=o->type==SH_TARGET?show_lane(o,visible_lap(me,o->s)):o->side*(o->type==SH_WHEEL?106:77);Pos p=pos_at(o->s,lane);int f=((int)(gt*(o->type==SH_WHEEL?5:4))+i)%st[q].b->frames;n=add(n,p.x,p.h,p.y,1,1,f,o->side<0);}bb_draw(st[q].b,il,n);}
  hzMin=0;
  n=0;for(int i=0;i<T.nCoin;i++)if(!(me->run.coins>>i&1)&&absf(gap(T.coins[i].s,viewS))<600){Pos p=pos_at(T.coins[i].s,T.coins[i].x+(me->x-T.coins[i].x)*me->run.pull[i]);n=add(n,p.x,p.h+7.6f+.6f*fm_sinf(gt*6+i),p.y,12,0,((int)(gt*13)+i)&7,0);}bb_draw(icoCoin,il,n);
  n=0;for(int i=0;i<T.nBox;i++){Box*b=&boxes[i];if(can_collect(b,me,visible_lap(me,b->s))){Pos p=pos_at(b->s,b->x);n=add(n,p.x,p.h+1+1.3f*fm_sinf(gt*3.4f+i),p.y,1,0,((int)(gt*6)+i)&3,0);}}bb_draw(T.crate,il,n);
  n=0;for(int i=0;i<T.nHoop;i++){float d=gap(T.hoops[i].s,viewS);if(absf(d)>560)continue;int lp=visible_lap(me,T.hoops[i].s);if(me->run.hoops[i]>>lp&1)continue;Pos p=pos_at(T.hoops[i].s,hoop_lane(i,lp));n=add(n,p.x,p.h,p.y,1,0,(int)(gt*8)&3,0);}bb_draw(T.hoop,il,n);
  if(story&&me->lap<3&&!(earned&gates[me->lap].bit)){Gate*o=&gates[me->lap];Pos p=pos_at(o->s,o->x);n=add(0,p.x,p.h+12+1.5f*fm_sinf(gt*5),p.y,19,0,0,0);bb_draw(icons[24],il,n);}
  // projectiles, grouped by artwork
  for(int id=0;id<25;id++){n=0;for(int i=0;i<48;i++){Shot*q=&shots[i];if(!q->on||q->id!=id)continue;Pos p=pos_at(q->s,q->x);float h=flight(q);BB*b=id==6?icoPunt:id==24?icoPunr:id==17?icoDisc:NULL;n=add(n,p.x,p.h+h+(id==19?1:0),p.y,PW[id],0,b?((int)(q->age*(id==17?14:16))%b->frames):0,(int)(q->age*6)&1&&!b);}
    if(n)bb_draw(id==6?icoPunt:id==24?icoPunr:id==17?icoDisc:icons[id],il,n);}
  PR(4);// --- karts
  bb_mode(fogc);
  int gh=ck(CK_GHOST)||mode==M_TT;for(int ps=0;ps<=gh;ps++){if(ps){ // Ghost Rivals: drawn last and see-through
    rdpq_mode_combiner(RDPQ_COMBINER1((ENV,TEX0,PRIM_ALPHA,TEX0),(TEX0,0,ENV,0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_zbuf(true,false);rdpq_set_env_color(mode==M_TT?RGBA32(170,232,255,205):RGBA32(150,205,255,140));}
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(cz[i]<0)continue;if(gh&&(c->player?0:1)!=ps)continue;if((c!=me||cine.on)&&cz[i]<33)continue;float k0=FY/cz[i],k=k0*kart_k(c),lift=jump_h(c);if(cxs[i]+9*k<VX||cxs[i]-9*k>VX+VW)continue;
    float base=tangent(c->s)-atan2f(cdy,cdx)+(c->player?chassis(c):c->yaw*1.5f+c->slide*.30f)-fm_atan2f(cxs[i]-CX,FX)+(c->spin?TAU*c->spin/c->spinTime:0);
    if(c->skill&&c->id==13)base+=c->skill*9;if(c->trick>0)base+=c->trickDir*TAU*(1-c->trick/c->trickLen);int view=yaw_view(base);int pose=c->drift?2:((int)(absf(c->s)/9)&1);if(c->v<3)pose=0;
    float cmp=c->settle?fm_sinf((.29f-c->settle)*26)*c->settle*.5f:0;if(c->spin)lift+=.18f*fm_sinf((1-c->spin/c->spinTime)*PI_);if(c->skill&&c->id==13)lift+=absf(fm_sinf(c->skill*4));
    kart_sprite(i,c->set,pose*48+view,cxs[i],cys[i]-lift*11*k0,k*.25f*(1+cmp),k*.25f*(1-cmp),zval(cz[i],k<k0?7:2),ps?maxf(mode==M_TT?150:70,hazef(cz[i])):hazef(cz[i]));}}
  if(gh)bb_mode(fogc);
  // carried status icons
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(cz[i]<20)continue;float lift=jump_h(c)*11;int ic=-1;if(c->wrapped)ic=9;else if(c->spin&&c->struck>=0)ic=c->struck;if(ic<0)continue;n=0;if(c->wrapped)n=add(0,cp[i].x,cp[i].h+8+lift,cp[i].y,19,5,0,0);else for(int j=0;j<3;j++){float a=j*TAU/3+gt*8;n=add(n,cp[i].x-cdy*fm_cosf(a)*8,cp[i].h+18+fm_sinf(a)*2,cp[i].y+cdx*fm_cosf(a)*8,6,5,0,0);}
    bb_draw(ic==24?icoPunr:ic==6?icoPunt:ic==17?icoDisc:ic==22?icons[24]:ic==23?icons[25]:icons[ic<25?ic:24],il,n);}
  PR(5);// --- light: boost flames, drift sparks, shields, headlamps
  glow_mode(spGlow);if(mode==M_TT&&cz[1]>33&&!cars[1].done){float k=FY/cz[1];blob(cxs[1],cys[1]-(8+jump_h(&cars[1])*11)*k,(13+fm_sinf(gt*5))*k,12*k,zval(cz[1],-4),RGBA32(120,225,255,95));}
  for(int i=0;i<NCARS;i++){Car*c=&cars[i];if(cz[i]<20||(mode==M_TT&&i)||(c!=me&&cz[i]<33))continue;float k=FY/cz[i],lift=jump_h(c)*11*k,x=cxs[i];k*=kart_k(c);float y=cys[i]-lift;int z=zval(cz[i],4);
    float ya=tangent(c->s)-atan2f(cdy,cdx)+(c->player?chassis(c):c->yaw*1.5f),sn,cs;fm_sincosf(ya,&sn,&cs);
    if(c->boost>0&&!c->spin&&cs>.3f){float fl=1+.22f*fm_sinf(gt*43+i);for(int s=-1;s<=1;s+=2){float u=(s*8*cs-22*sn)*.25f*k,w=(-14+.36f*22*cs)*.25f*k;blob(x+u,y+w+1.0f*k,2.1f*k*fl,3.2f*k*fl,z,RGBA32(60,225,255,220));blob(x+u,y+w+.5f*k,1.0f*k,1.8f*k*fl,z,RGBA32(255,255,255,255));}}
    if(!lift&&(c->drift>0||(absf(c->x)>62&&c->v>30))){int off=absf(c->x)>62;int tr=drift_tier(c->drift);uint32_t col=off?0xE8D2A0:(const uint32_t[]){0x66E9FF,0xFFC03A,0xFF6A3A,0xE06BFF}[tr];float gr=1+.28f*tr;for(int s=-1;s<=1;s+=2)for(int j=0;j<4;j++){float age=fmodp(gt*4+j*.25f+(s>0?.12f:0),1),u=s*(4+age*3)*cs-4.2f*sn-c->wheel*age*8,w=.36f*(s*4*sn+4.2f*cs)-1.5f+age*2.7f-fm_sinf(age*PI_)*2.2f;blob(x+u*k,y+w*k,(.7f+age)*k*(off?1.2f:gr),(.7f+age)*k*(off?1.1f:gr),z,RGA(col,(int)((off?120:230)*(1-age))));}if(tr&&!off)for(int s=-1;s<=1;s+=2)blob(x+(s*4*cs-4.2f*sn)*k,y+(.36f*(s*4*sn+4.2f*cs)-1.5f)*k,(2.2f+.9f*tr+.5f*fm_sinf(gt*47+s))*k,(1.8f+.7f*tr)*k,z,RGA(col,120));}
    if(c->guard>0)blob(x,y-7*k,13*k,13*k,z,RGBA32(90,205,255,120));if(c->sun>0)blob(x,y-7*k,16*k,16*k,z,RGBA32(255,190,40,130));
    if(c->magnet>0)for(int j=0;j<6;j++){float a=gt*5+j*1.05f,r=(19-fmodp(gt*19+j*4,14));blob(x+fm_cosf(a)*r*k,y+(-4+fm_sinf(a)*r*.45f)*k,1.5f*k,1.5f*k,z,RGBA32(255,130,240,220));}
    if(T.night&&cs>.2f&&c!=me)for(int s=-1;s<=1;s+=2)blob(x+(s*10.1f*cs-21*sn)*.25f*k,y-4.2f*k,1.9f*k,1.4f*k,z,RGBA32(255,60,60,190));}
  for(int i=0;i<80;i++)if(sparks[i].on){Spark*f=&sparks[i];float sg=gap(f->s,viewS);if(sg<-40||sg>500)continue;Pos p=pos_at(f->s,f->x);float sx,sy,z=proj(p.x,p.h+5+f->up*f->age-57*f->age*f->age,p.y,&sx,&sy);if(z<16||z>500)continue;float k=FY/z,r=(1-f->age/.57f)*2.3f*k;blob(sx,sy,r,r,zval(z,3),RGA(f->col,235));}
  for(int i=0;i<4;i++)if(rings[i].on){Ring*r=&rings[i];float age=.65f-r->life,R=r->radius*minf(1,age/.36f);uint32_t c=r->id==15?0xE582FF:HUES[r->id];for(int j=0;j<28;j++){float a=j*TAU/28;Pos p=pos_at(r->s+R*fm_cosf(a),clampf(r->x+R*fm_sinf(a),-170,170));float sx,sy,z=proj(p.x,p.h+3,p.y,&sx,&sy);if(z<18||z>500)continue;float k=FY/z;blob(sx,sy,7*k,4*k,zval(z,3),RGA(c,(int)(minf(1,r->life*3.5f)*230)));}}
  for(int i=0;i<48;i++)if(shots[i].on&&shots[i].id!=19&&shots[i].id!=4){Shot*q=&shots[i];Pos p=pos_at(q->s,q->x);float sx,sy,z=proj(p.x,p.h+flight(q),p.y,&sx,&sy);if(z<18||z>500)continue;float k=FY/z;blob(sx,sy,PW[q->id]*.8f*k,PW[q->id]*.8f*k,zval(z,-3),RGA(HUES[q->id],90));}
  if(T.id==2){for(int i=0;i<T.nShow;i++)if(T.shows[i].type==SH_FRAME&&absf(gap(T.shows[i].s,viewS))<600)for(int s=-1;s<=1;s+=2){Pos p=pos_at(T.shows[i].s,s*50);float sx,sy,z=proj(p.x,p.h+1,p.y,&sx,&sy);if(z<18)continue;float k=FY/z;int on=T.shows[i].j==((int)(clock_*10)%11);blob(sx,sy,(on?7:4)*k,(on?4:2.4f)*k,zval(z,3),on?RGBA32(255,205,90,255):RGBA32(150,250,255,230));}}
  if(T.id==7){for(int i=0;i<T.nShow;i++)if(T.shows[i].type==SH_FRAME&&absf(gap(T.shows[i].s,viewS))<600){int l=visible_lap(me,T.shows[i].s),zn=absf(gap(T.shows[i].s,T.zones[0].s))<260?0:1,side=(l+zn)&1?-1:1;Pos p=pos_at(T.shows[i].s,side*30);float sx,sy,z=proj(p.x,p.h+1,p.y,&sx,&sy);if(z<18)continue;float k=FY/z;blob(sx,sy,13*k,3*k,zval(z,3),RGBA32(110,255,245,200));}}
  // --- dust and smoke
  {int first=1;for(int i=0;i<NPUFF;i++)if(puffs[i].on){Puff*f=&puffs[i];float sx,sy,z=proj(f->x,f->h,f->y,&sx,&sy);if(z<20||z>330)continue;float u=f->age/f->life,k=FY/z,r=(f->size+f->grow*u)*k;if(r>70)r=70;if(first){first=0;glow_mode(spPuff);}int a=(int)(f->a*(1-u)*(z<40?(z-20)/20:1));if(T.dark)a=a*2/3;blob(sx,sy-r*.3f,r,r*.86f,zval(z,3),RGA(f->col,a));}}
  if(vh==240&&(T.id==16||(!T.night&&T.id<16&&T.id!=9&&T.id!=10&&T.id!=14))){extern void segline(float x0,float y0,float x1,float y1,float w);ui_mode();float a0=atan2f(cdy,cdx),hy=CY-FY*tanf(cpitch);
    if(T.id==16){float p=2.9f,u=fmodp(gt,p)/p;int n=(int)(gt/p);if(u<.24f){float k=u/.24f,x=vx+fmodp(n*137.f,260)+30+k*74,y=vy+8+fmodp(n*61.f,40)+k*24;for(int j=0;j<5;j++){rdpq_set_prim_color(RGBA32(215,240,255,(int)(235*(1-k)*(1-j*.19f))));segline(x-j*8,y-j*2.6f,x-j*8-9,y-j*2.6f-2.9f,2.2f-j*.35f);}}}
    else{int gal=T.id==1||T.id==4||T.id==8||T.id==13||T.id==15;for(int i=0;i<7;i++){float an=wrapa(i*.11f+(i&1?.05f:-.05f)+gt*.021f+(T.id*1.3f)-a0);if(absf(an)>.95f)continue;float sx=CX+FX*tanf(an),sy=hy-34-7*(i%3)-i*2.2f+3*fm_sinf(gt*.8f+i),f=fm_sinf(gt*(gal?11:6)+i*1.9f),w=4.6f-.3f*(i%3);if(sy<vy+3)continue;rdpq_set_prim_color(gal?(i&1?RGBA32(236,140,150,235):RGBA32(170,172,186,235)):RGBA32(250,251,255,235));segline(sx,sy,sx-w,sy-2.6f*f-.8f,1.5f);segline(sx,sy,sx+w,sy-2.6f*f-.8f,1.5f);}}}
  rain_draw(me->yaw);
  if(!cine.on&&me->player&&!me->done&&(fovK[me->player-1]>.12f)){extern void segline(float x0,float y0,float x1,float y1,float w);ui_mode();float st=fovK[me->player-1];int nl=vw<200?8:sp?10:15;for(int j=0;j<nl;j++){float a=j*2.399f+(int)(gt*6+j*.37f)*1.7f,ph=fmodp(gt*2.3f+j*.137f,1),ca=fm_cosf(a),sa=fm_sinf(a),r0=(.40f+.42f*ph)*vw*.62f,r1=r0+(.05f+.13f*st)*vw;if(absf(sa)<.12f)continue;
      rdpq_set_prim_color(RGBA32(235,250,255,(int)(105*st*(1-ph))));segline(CX+ca*r0,vy+vh*.44f+sa*r0*.72f,CX+ca*r1,vy+vh*.44f+sa*r1*.72f,1.6f);}}
  PR(6);clipL=clipT=0;clipR=320;clipB=240;
}
#include "battle_view.h"
