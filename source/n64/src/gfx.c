#include "lk.h"
#include <stdarg.h>
float uiX,uiY;   // everything drawn with the 2D helpers moves by this much, so any screen can slide in
static uint32_t rs=0x1234567; static int kfr=10;
int irand(int n){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return n>0?(rs>>8)%n:0;}
float frand(float n){return (irand(65536)/65536.0f)*n;}
void *load_file(const char *fmt,...){
  char p[96]; strcpy(p,"rom:/"); va_list v; va_start(v,fmt); vsnprintf(p+5,90,fmt,v); va_end(v);
  int sz=0; void*d=asset_load(p,&sz); assertf(d,"missing %s",p); data_cache_hit_writeback_invalidate(d,(sz+15)&~15); return d;
}
BB *bb_load(const char *fmt,...){char p[80];va_list v;va_start(v,fmt);vsnprintf(p,80,fmt,v);va_end(v);return load_file("bb/%s.bb",p);}

float clipL=0,clipR=320,clipT=0,clipB=240; // the view being drawn
// ---- cutout billboards. One texture chunk is loaded once and drawn for every instance.
void bb_mode(color_t haze){
  rdpq_set_mode_standard(); rdpq_mode_tlut(TLUT_RGBA16); rdpq_mode_filter(FILTER_BILINEAR); rdpq_mode_alphacompare(110);
  rdpq_mode_zbuf(true,true); rdpq_mode_zoverride(true,0,0);
  rdpq_mode_combiner(RDPQ_COMBINER1((ENV,TEX0,PRIM_ALPHA,TEX0),(0,0,0,TEX0)));
  rdpq_set_env_color(haze); rdpq_set_prim_color(RGBA32(255,255,255,0));
}
// Straight 8-bit texture load for our own art (rows packed, 32 or 64 wide, up to 2 KB). A third of the work of rdpq_tex_upload.
static void up8(const uint8_t*p,int w,int h){
  rdpq_set_texture_image_raw(0,PhysicalAddr(p),FMT_RGBA16,w/2,h);rdpq_set_tile(TILE2,FMT_RGBA16,0,0,NULL);rdpq_load_block(TILE2,0,0,w*h/2,w);
  rdpq_tileparms_t tp={0};tp.s.clamp=tp.t.clamp=true;rdpq_set_tile(TILE0,FMT_CI8,0,w,&tp);rdpq_set_tile_size(TILE0,0,0,w,h);
}
void bb_begin(const BB*b){rdpq_tex_upload_tlut((uint16_t*)b->pal,0,256);}
static inline void texrect(float x0,float y0,float x1,float y1,int s0,int t0,int s1,int t1){
  __rdpq_texture_rectangle_scaled_fx(TILE0,(int)(x0*4),(int)(y0*4),(int)(x1*4),(int)(y1*4),s0,t0,s1,t1);
}
void bb_draw(const BB*b,const Inst*l,int n){
  if(!n)return; bb_begin(b); int rows=(b->h-1)/(b->ch-1); if(b->h<=b->ch&&b->h!=(b->ch-1)+1)rows=1; if(rows<1)rows=1;
  int st=bb_stride(b); uint32_t used=0; for(int i=0;i<n;i++)used|=1u<<l[i].frame;
  int lastHaze=-1; int ch=b->h<b->ch?b->h:b->ch; int s1=(b->w-1)*32,t1=(ch-1)*32;
  for(int f=0;f<b->frames;f++)if(used>>f&1)for(int r=0;r<rows;r++){
    up8(b->px+f*st+r*(b->ch-1)*b->w,b->w,ch);
    for(int i=0;i<n;i++){ const Inst*q=&l[i]; if(q->frame!=f)continue;
      float H=(b->y1-b->y0)*q->k,top=q->sy-b->y1*q->k, y0=top+H*r/rows,y1=top+H*(r+1)/rows; if(y1<clipT||y0>clipB)continue;
      float x0=q->sx+(q->flip?-b->x1:b->x0)*q->k,x1=q->sx+(q->flip?-b->x0:b->x1)*q->k; if(x1<clipL||x0>clipR)continue;
      if(q->haze!=lastHaze){rdpq_set_prim_color(RGBA32(255,255,255,q->haze));lastHaze=q->haze;}
      rdpq_set_prim_depth_raw(q->z,0);
      if(q->flip)texrect(x0,y0,x1,y1,s1,0,0,t1); else texrect(x0,y0,x1,y1,0,0,s1,t1);
    }
  }
}
static void mode2d_ci(void){rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_alphacompare(110);}
void ico(const BB*b,int frame,float x,float y,float size){x+=uiX;y+=uiY;
  mode2d_ci(); rdpq_mode_combiner(RDPQ_COMBINER_TEX); bb_begin(b);
  surface_t s=surface_make((void*)(b->px+frame*bb_stride(b)),FMT_CI8,b->w,b->h,b->w); rdpq_tex_upload(TILE0,&s,NULL);
  float h=size*.5f; texrect(x-h,y-h,x+h,y+h,0,0,(b->w-1)*32,(b->h-1)*32);
}
static BB*faces[KART_SETS];
BB*face_bb(int s){if(!faces[s])faces[s]=bb_load("face%d",s);return faces[s];}
void faces_free(void){rspq_wait();for(int i=0;i<KART_SETS;i++)if(faces[i]){free(faces[i]);faces[i]=NULL;}}
void face(int set,int blink,float x,float y,float size){x+=uiX;y+=uiY;
  BB*b=face_bb(set); mode2d_ci(); rdpq_mode_combiner(RDPQ_COMBINER_TEX); bb_begin(b); int st=bb_stride(b);
  for(int r=0;r<2;r++){ surface_t s=surface_make(b->px+(blink?st:0)+r*31*64,FMT_CI8,64,32,64); rdpq_tex_upload(TILE0,&s,NULL);
    texrect(x-size/2,y-size+size*r/2,x+size/2,y-size+size*(r+1)/2,0,0,63*32,31*32);}
}
// ---- full-colour pictures, loaded on demand
static struct{char n[12];CI8*d;int used;}pc[10]; static int pcT;
void pic(const char*name,float x,float y,float sx,float sy){
  int k=-1,o=0; for(int i=0;i<10;i++){if(pc[i].d&&!strcmp(pc[i].n,name)){k=i;break;}if(pc[i].used<pc[o].used)o=i;}
  if(k<0){k=o;if(pc[k].d){rspq_wait();free(pc[k].d);}strncpy(pc[k].n,name,11);pc[k].d=load_file("pic/%s.ci8",name);}
  pc[k].used=++pcT; CI8*c=pc[k].d;if(x||y||sx!=1){x+=uiX;y+=uiY;}   // full-screen backdrops stay put
  rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(sx==1&&sy==1?FILTER_POINT:FILTER_BILINEAR);rdpq_mode_combiner(RDPQ_COMBINER_TEX);
  rdpq_tex_upload_tlut(c->pal,0,256); surface_t s=surface_make(c->px,FMT_CI8,c->w,c->h,c->w);
  rdpq_tex_blit(&s,x,y,&(rdpq_blitparms_t){.scale_x=sx,.scale_y=sy,.filtering=(sx!=1)});
}
void pics_free(void){rspq_wait();for(int i=0;i<10;i++)if(pc[i].d){free(pc[i].d);pc[i].d=NULL;pc[i].used=0;pc[i].n[0]=0;}}

// ---- karts: 64x64 frames streamed from the cartridge through a small cache
// 112 frames (448 KB) fit a standard console. With an Expansion Pak nearly every frame of a race stays in memory,
// so the game rarely has to stop and wait for the cartridge.
#define KC_BASE 112
#define KC_PAK 896
#define KF 144
static int KC=KC_BASE;static struct{int key,last;uint8_t h0,h1;}kc[KC_PAK];static int16_t kidx[KART_SETS][KF]; int kmiss,kstall;uint32_t kticks; static uint8_t*kbuf; static pi_addr_t krom[KART_SETS]; static uint16_t kpal[NCARS+4][256] __attribute__((aligned(16)));
void kart_cache_init(void){if(is_memory_expanded())KC=KC_PAK;kbuf=memalign(16,KC*4096);if(!kbuf){KC=KC_BASE;kbuf=memalign(16,KC*4096);}memset(kidx,-1,sizeof kidx);for(int i=0;i<KC;i++){kc[i].key=-1;kc[i].last=-100;}for(int i=0;i<KART_SETS;i++){char p[32];sprintf(p,"kart/%d.bin",i);krom[i]=dfs_rom_addr(p);assertf(krom[i],"no %s",p);}}
void kart_cache_frame(void){kfr++;}
// A battle has four karts, not eight, so on a standard console it borrows the back of this cache for the arena
void*kart_cache_lend(int bytes){int n=(bytes+4095)/4096;if(KC>KC_BASE||KC-n<44)return NULL;rspq_wait();for(int i=KC-n;i<KC;i++){if(kc[i].key>=0)kidx[kc[i].key>>8][kc[i].key&255]=-1;kc[i].key=-1;kc[i].last=-100;}KC-=n;data_cache_hit_writeback_invalidate(kbuf+KC*4096,n*4096);return kbuf+KC*4096;}
void kart_cache_return(void){if(KC<KC_BASE)KC=KC_BASE;}
static int kcur;static uint8_t*kframe(int set,int f){
  int o=kidx[set][f];if(o>=0){kc[o].last=kfr;kcur=o;return kbuf+o*4096;}
  uint32_t t=TICKS_READ();o=0;for(int i=1;i<KC;i++)if(kc[i].last<kc[o].last)o=i;
  if(kc[o].last>kfr-4){rspq_wait();kstall++;}
  if(kc[o].key>=0)kidx[kc[o].key>>8][kc[o].key&255]=-1;
  kidx[set][f]=o;kc[o].key=set*256+f;kc[o].last=kfr;uint8_t*p=kbuf+o*4096;data_cache_hit_invalidate(p,4096);dma_read(p,krom[set]+f*4096,4096);kmiss++;kticks+=TICKS_SINCE(t);kc[o].h0=0;kcur=o;return p;
}
// Expansion Pak only: fetch the angles a race uses most (seen from behind, all three steering poses) before the lights go green
void kart_preload(int set,int rear){
  if(KC<=KC_BASE)return;
  for(int v=-9;v<=9;v++){for(int p=0;p<3;p++)kframe(set,p*48+imod(rear+v,48));mixer_try_play();}
}
void kart_pals_load(int slot,int set,int finish){char p[32];sprintf(p,"kart/%d.pal",set);pi_addr_t a=dfs_rom_addr(p);rspq_wait();data_cache_hit_invalidate(kpal[slot],512);dma_read(kpal[slot],a+finish*512,512);}
void kart_sprite(int slot,int set,int frame,float x,float y,float kx,float ky,int z,int haze){
  uint8_t*p=kframe(set,frame); rdpq_tex_upload_tlut(kpal[slot],0,256);
  if(z>=0){rdpq_set_prim_depth_raw(z,0);rdpq_set_prim_color(RGBA32(255,255,255,haze));}
  float x0=x-32*kx,x1=x0+63*kx,top=y-62*ky;
  if(!ck(CK_HEAD)){for(int r=0;r<2;r++){up8(p+r*31*64,64,32);texrect(x0,top+r*31*ky,x1,top+(r+1)*31*ky,0,0,63*32,31*32);}return;}
  // Big Heads: the driver sits in the top 24 rows. Rows 4 to 14 hold nothing but the head, so they give its width
  if(!kc[kcur].h0){int a=63,b=0;for(int v=4;v<14;v++)for(int u=1;u<63;u++)if(p[v*64+u]){if(u<a)a=u;if(u>b)b=u;}if(a>b){a=20;b=44;}kc[kcur].h0=a>1?a-1:1;kc[kcur].h1=b+1;}
  float a=kc[kcur].h0,b=kc[kcur].h1,m=x0+(a+b)*.5f*kx,w=(b-a)*.5f*kx*1.8f,base=top+25*ky;
  up8(p+31*64,64,32);texrect(x0,top+31*ky,x1,top+62*ky,0,0,63*32,31*32);up8(p,64,32);texrect(x0,top,x1,top+31*ky,0,0,63*32,31*32);
  if(z>=0)rdpq_set_prim_depth_raw(z>60?z-60:0,0);texrect(m-w,base-25*1.8f*ky,m+w,base,(int)(a*32),0,(int)(b*32),25*32);
}
// ---- battle artwork, only in memory while a battle is on
BB*bbBall,*bbSoap,*bbLoon;static BB*bbMask,*bi[BI_N];static uint8_t*heads;
void battle_art(int on){
  if(on==!!bbBall)return;if(on){bbBall=bb_load("bball");bbSoap=bb_load("bsoap");if(!bbLoon)bbLoon=bb_load("bloon");bbMask=bb_load("bmask");heads=load_file("kart/heads.bin");}
  else{rspq_wait();free(bbBall);free(bbSoap);free(bbMask);free(heads);bbBall=bbSoap=bbMask=NULL;heads=NULL;}
}
void bicon(int item,float x,float y,float size,float t){if(item==BI_FOOTY){ico(icoPunt,(int)(t*12)&7,x,y,size);return;}if(!bi[item])bi[item]=bb_load("bi%d",item);ico(bi[item],0,x,y,size);}
void loon(int f,float x,float y,float s,int on){ // balloon counter: x is the middle, y the top
  x+=uiX;y+=uiY;
  if(!bbLoon)bbLoon=bb_load("bloon");mode2d_ci();if(on)rdpq_mode_combiner(RDPQ_COMBINER_TEX);else{rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,PRIM),(0,0,0,TEX0)));rdpq_set_prim_color(RGBA32(52,66,104,255));}
  bb_begin(bbLoon);up8(bbLoon->px+f*bb_stride(bbLoon),32,40);texrect(x-s*.5f,y,x+s*.5f,y+s*1.25f,0,0,31*32,39*32);
}
// The balaclava: one of 16 knitted heads, laid over the driver's own. heads.bin says where the head is in every kart picture
void kart_mask(int set,int frame,float x,float y,float kx,float ky,int z,int haze){
  const uint8_t*h=heads+(set*KF+frame)*4;float x0=x-32*kx,top=y-62*ky,a=x0+(h[0]-16)*.25f*kx,b=top+(h[1]-16)*.25f*ky,c=x0+(h[2]-16)*.25f*kx,d=top+(h[3]-16)*.25f*ky;
  if(ck(CK_HEAD)){float m=(a+c)*.5f,w=(c-a)*.9f,base=top+25*ky;a=m-w;c=m+w;b=base-(base-b)*1.8f;d=base-(base-d)*1.8f;}
  int f=imod((frame%48-24+1)/3+(frame%48-24+1<0&&(frame%48-24+1)%3?-1:0),16);bb_begin(bbMask);up8(bbMask->px+f*bb_stride(bbMask),32,32);rdpq_set_prim_depth_raw(z>90?z-90:0,0);rdpq_set_prim_color(RGBA32(255,255,255,haze));texrect(a,b,c,d,0,0,31*32,31*32);
}
int set_for(int id,int v){
  if(id==6&&v==7)return 18; if(id==6&&v==6)return 19; if(id==1&&v==7)return 20; if(id==1&&v==6)return 21;
  if(id==16){if(v==1)return 22;if(v==2)return 23;if(v==3||v==4)return 24;if(v==7)return 25;return 16;} return id;
}
// ---- interface
sprite_t *spLogo,*spLogoS,*spBtn[3],*spLight[4],*spGlow,*spShadow,*spPuff,*spCover[2][2],*spCover16; BB*icons[26],*icoCoin,*icoPunt,*icoPunr,*icoDisc;
static sprite_t*sl(const char*n){char p[48];sprintf(p,"rom:/%s.sprite",n);return sprite_load(p);}
void ui_init(void){
  const char*fn[]={"","small","text","title","huge"};
  for(int i=1;i<=4;i++){char p[40];sprintf(p,"rom:/%s.font64",fn[i]);rdpq_font_t*f=rdpq_font_load(p);
    const uint32_t c[]={0xFFFAEE,0xFFC94D,0x7CEBFF,0xFF6A5E,0x0D1937,0x74F5A6,0xA9B9D6,0xFFA0E4};
    for(int k=0;k<8;k++)rdpq_font_style(f,k,&(rdpq_fontstyle_t){.color=RGB(c[k]),.outline_color=k==C_NAVY?RGB(0xFFF8DC):RGB(0x0A1230)});
    rdpq_text_register_font(i,f);}
  spLogo=sl("logo");spLogoS=sl("logos");spBtn[0]=sl("btn_gold");spBtn[1]=sl("btn_cyan");spBtn[2]=sl("btn_white");
  for(int i=0;i<4;i++){char p[12];sprintf(p,"light%d",i);spLight[i]=sl(p);} spCover[0][0]=sl("cover6_0");spCover[0][1]=sl("cover6_1");spCover[1][0]=sl("cover1_0");spCover[1][1]=sl("cover1_1");spCover16=sl("cover16"); spGlow=sl("glow.i8");spShadow=sl("shadow.i8");spPuff=sl("puff.i8");
  for(int i=0;i<25;i++)icons[i]=bb_load("gear%d",i); icons[25]=bb_load("gear23b");icoCoin=bb_load("coin");icoPunt=bb_load("punt");icoPunr=bb_load("punr");icoDisc=bb_load("disc");
}
void ui_mode(void){rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER_FLAT);rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);}
void rectc(float x,float y,float w,float h,color_t c){if(w<=0||h<=0)return;x+=uiX;y+=uiY;rdpq_set_prim_color(c);rdpq_fill_rectangle(x,y,x+w,y+h);}
void panel(float x,float y,float w,float h,color_t c,color_t b){
  ui_mode(); rectc(x+1,y,w-2,1,b);rectc(x+1,y+h-1,w-2,1,b);rectc(x,y+1,1,h-2,b);rectc(x+w-1,y+1,1,h-2,b);
  rectc(x+1,y+1,w-2,h-2,c); rectc(x+1,y+1,w-2,h*.42f,RGBA32(255,255,255,16));
}
void txt(int font,int col,int align,float x,float y,const char*fmt,...){
  char b[256];va_list v;va_start(v,fmt);int n=vsnprintf(b,256,fmt,v);va_end(v);x+=uiX;y+=uiY;
  static struct{uint32_t h;int last;rspq_block_t*b;}tc[96];uint32_t h=2166136261u;for(int i=0;i<n&&i<255;i++)h=(h^(uint8_t)b[i])*16777619u;h=(h^(uint32_t)(int)(x*4))*16777619u;h=(h^(uint32_t)(int)(y*4))*16777619u;h=(h^(font*64+col*4+align))*16777619u;if(!h)h=1;
  int o=0,cached=!(b[n-1]>='0'&&b[n-1]<='9'&&n>3&&b[n-3]=='.')&&y==(int)y&&x==(int)x&&!uiX&&!uiY;
  if(cached){for(int i=0;i<96;i++){if(tc[i].h==h&&tc[i].b){tc[i].last=kfr;rspq_block_run(tc[i].b);return;}if(tc[i].last<tc[o].last)o=i;}if(tc[o].b&&tc[o].last>kfr-4)cached=0;}
  if(cached){if(tc[o].b)rspq_block_free(tc[o].b);tc[o].h=h;tc[o].last=kfr;rspq_block_begin();}
  rdpq_textparms_t p={.style_id=col,.disable_aa_fix=true};
  if(align==1){p.align=ALIGN_CENTER;p.width=400;x-=200;}else if(align==2){p.align=ALIGN_RIGHT;p.width=400;x-=400;}
  rdpq_text_print(&p,font,x,y,b);
  if(cached){tc[o].b=rspq_block_end();rspq_block_run(tc[o].b);}
}
void para(int font,int col,float x,float y,int w,int chars,const char*s){x+=uiX;y+=uiY;rdpq_textparms_t p={.style_id=col,.width=w,.wrap=WRAP_WORD,.max_chars=chars,.disable_aa_fix=true,.line_spacing=font==F_S?-1:1};rdpq_text_print(&p,font,x,y,s);}
void spr(sprite_t*s,float x,float y,float sx,float sy){x+=uiX;y+=uiY;
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER_TEX);rdpq_mode_alphacompare(100);rdpq_mode_filter(sx==1&&sy==1?FILTER_POINT:FILTER_BILINEAR);
  rdpq_sprite_blit(s,x,y,&(rdpq_blitparms_t){.cx=s->width/2,.cy=s->height/2,.scale_x=sx,.scale_y=sy,.filtering=(sx!=1)});
}
void glow2d(float x,float y,float w,float h,color_t c){x+=uiX;y+=uiY;
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,PRIM),(TEX0,0,PRIM,0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_filter(FILTER_BILINEAR);rdpq_set_prim_color(c);
  surface_t s=sprite_get_pixels(spGlow);rdpq_tex_upload(TILE0,&s,NULL);texrect(x-w,y-h,x+w,y+h,0,0,31*32,31*32);
}
void fmt_time(char*o,float s){int cs=(int)(s*100+.5f);sprintf(o,"%d:%02d.%02d",cs/6000,cs/100%60,cs%100);}
void icon_item(int id,float x,float y,float size,float t){
  if(id==24)ico(icoPunr,(int)(t*14)&7,x,y,size); else if(id==6)ico(icoPunt,(int)(t*14)&7,x,y,size); else if(id==17)ico(icoDisc,(int)(t*12)&3,x,y,size);
  else if(id==22)ico(icons[24],0,x,y,size); else if(id==23)ico(icons[25],0,x,y,size); else if(id>=0&&id<25)ico(icons[id],0,x,y,size);
}
