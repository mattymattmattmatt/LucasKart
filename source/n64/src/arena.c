#include "lk.h"
// Battle arenas. The ground is a 24 x 24 grid of 64-unit tiles: flat ones are two triangles, bowls and hills use up to 32.
// Walls, ramps and ledges are separate blocks. Driving and drawing both read the same heights, so karts sit exactly on what you see.
Arena A;
typedef struct __attribute__((packed)) {char m[4];uint32_t horizon,indoor,fog,top;float skyoff;uint32_t z0;float water,b[4];uint32_t farc[4];float rr;uint32_t n[8];} AHdr;
#define F(x) ((int)((x)*RS))
static void vset(T3DVertPacked*v,int i,int x,int y,int z,uint32_t c,int s,int t){
  int16_t*p=t3d_vertbuffer_get_pos(v,i);p[0]=x;p[1]=y;p[2]=z;*t3d_vertbuffer_get_color(v,i)=c;int16_t*u=t3d_vertbuffer_get_uv(v,i);u[0]=s;u[1]=t;*t3d_vertbuffer_get_norm(v,i)=0;
}
static void*muc(int n){void*p=memalign(16,n);assertf(p,"out of memory (%d)",n);memset(p,0,n);return p;}
static void*lent[8];static int nLent;static void*lend(int n){void*p=nLent<8?kart_cache_lend(n):NULL;if(p){lent[nLent++]=p;return p;}return memalign(16,n);}
static void give(void*p){for(int i=0;i<nLent;i++)if(lent[i]==p)return;free(p);}
static uint32_t shadec(uint32_t tint,float k){int r=(tint>>24)*k,g=(tint>>16&255)*k,b=(tint>>8&255)*k;return clampi(r,0,255)<<24|clampi(g,0,255)<<16|clampi(b,0,255)<<8|255;}
float shape_top(Shape*q,float x,float y){if(!q->axis)return q->ta;float u=q->axis==1?(x-q->x0)/(q->x1-q->x0):(y-q->y0)/(q->y1-q->y0);return q->ta+(q->tb-q->ta)*clampf(u,0,1);}
// which blocks and posts are near each 64-unit square, so a check looks at one or two instead of all of them
static uint64_t nearS[256];static uint32_t nearP[256];static BScen*post[32];static int nPost;
static inline int cell(float x,float y){return clampi((int)(y/64),0,15)*16+clampi((int)(x/64),0,15);}
static void index_build(void){
  nPost=0;for(int i=0;i<A.nScen&&nPost<32;i++)if(A.sc[i].rad>0)post[nPost++]=&A.sc[i];
  for(int c=0;c<256;c++){float x0=(c&15)*64-16,y0=(c>>4)*64-16,x1=x0+96,y1=y0+96;nearS[c]=0;nearP[c]=0;for(int k=0;k<A.nShape;k++){Shape*q=&A.sh[k];if(q->x1>x0&&q->x0<x1&&q->y1>y0&&q->y0<y1)nearS[c]|=1ull<<k;}for(int k=0;k<nPost;k++){float r=post[k]->rad;if(post[k]->x+r>x0&&post[k]->x-r<x1&&post[k]->y+r>y0&&post[k]->y-r<y1)nearP[c]|=1u<<k;}}
}
float arena_ground(float x,float y){
  float u=clampf((x-BORG)/16,0,BNG-1.01f),v=clampf((y-BORG)/16,0,BNG-1.01f);int i=(int)u,j=(int)v;u-=i;v-=j;int16_t*a=A.h+j*BNG+i;
  return ((a[0]*(1-u)+a[1]*u)*(1-v)+(a[BNG]*(1-u)+a[BNG+1]*u)*v)/8;
}
float arena_support(float x,float y,float z,float*gx,float*gy){
  float u=clampf((x-BORG)/16,0,BNG-1.01f),v=clampf((y-BORG)/16,0,BNG-1.01f);int i=(int)u,j=(int)v;u-=i;v-=j;int16_t*a=A.h+j*BNG+i;
  float h=((a[0]*(1-u)+a[1]*u)*(1-v)+(a[BNG]*(1-u)+a[BNG+1]*u)*v)/8,sx=((a[1]-a[0])*(1-v)+(a[BNG+1]-a[BNG])*v)/128,sy=((a[BNG]-a[0])*(1-u)+(a[BNG+1]-a[1])*u)/128;
  for(uint64_t m=nearS[cell(x,y)];m;m&=m-1){Shape*q=&A.sh[__builtin_ctzll(m)];if(x<q->x0||x>q->x1||y<q->y0||y>q->y1)continue;float t=shape_top(q,x,y);if(t>z+BSTEP||t<=h)continue;h=t;sx=q->axis==1?(q->tb-q->ta)/(q->x1-q->x0):0;sy=q->axis==2?(q->tb-q->ta)/(q->y1-q->y0):0;}
  if(gx)*gx=sx;if(gy)*gy=sy;return h;
}
int arena_push(float*px,float*py,float z,float r,float*nx,float*ny){
  int hit=0;float x=*px,y=*py,sx=0,sy=0;
  int cl=cell(x,y);for(uint64_t m=nearS[cl];m;m&=m-1){Shape*q=&A.sh[__builtin_ctzll(m)];if(x<q->x0-r||x>q->x1+r||y<q->y0-r||y>q->y1+r)continue;
    float cx=clampf(x,q->x0,q->x1),cy=clampf(y,q->y0,q->y1);if(shape_top(q,cx,cy)<=z+BSTEP||(q->zu>-900&&z+15<q->zu))continue;
    float dx=x-cx,dy=y-cy,d2=dx*dx+dy*dy;if(d2>=r*r)continue;
    if(d2<1e-4f){ // centre is inside: leave by the nearest side
      float a=x-q->x0,b=q->x1-x,c=y-q->y0,d=q->y1-y,m=minf(minf(a,b),minf(c,d));dx=m==a?-1:m==b?1:0;dy=dx?0:m==c?-1:1;x+=dx*(m+r);y+=dy*(m+r);
    }else{float d=sqrtf(d2);dx/=d;dy/=d;x=cx+dx*r;y=cy+dy*r;}
    sx+=dx;sy+=dy;hit=1;}
  for(uint32_t m=nearP[cl];m;m&=m-1){BScen*o=post[__builtin_ctz(m)];float dx=x-o->x,dy=y-o->y,R=r+o->rad,d2=dx*dx+dy*dy;if(d2>=R*R||z>o->h+minf(40,o->size))continue;float d=sqrtf(d2)+1e-3f;dx/=d;dy/=d;x=o->x+dx*R;y=o->y+dy*R;sx+=dx;sy+=dy;hit=1;}
  // the outer wall: a rectangle with rounded corners
  float hx=(A.bx1-A.bx0)*.5f-r,hy=(A.by1-A.by0)*.5f-r,mx=(A.bx0+A.bx1)*.5f,my=(A.by0+A.by1)*.5f,cr=maxf(A.br-r,2),qx=absf(x-mx)-(hx-cr),qy=absf(y-my)-(hy-cr);
  if(qx>0&&qy>0){float d=sqrtf(qx*qx+qy*qy);if(d>cr){float ax=signf(x-mx)*qx/d,ay=signf(y-my)*qy/d;x-=ax*(d-cr);y-=ay*(d-cr);sx-=ax;sy-=ay;hit=1;}}
  else{if(qx>cr){float a=signf(x-mx);x-=a*(qx-cr);sx-=a;hit=1;}if(qy>cr){float a=signf(y-my);y-=a*(qy-cr);sy-=a;hit=1;}}
  if(!hit)return 0;float l=sqrtf(sx*sx+sy*sy);if(l<.01f){sx=mx-x;sy=my-y;l=sqrtf(sx*sx+sy*sy)+.01f;}*nx=sx/l;*ny=sy/l;*px=x;*py=y;return 1;
}
int arena_surf(float x,float y){int i=(int)(x/8),j=(int)(y/8);return i<0||j<0||i>127||j>127?0:A.surf[j*128+i];}
static int nf,np_,npMax;static void piece(const float p[4][3],const float uv[4][2],uint32_t c){ // corners: 0 1 / 2 3
  T3DVertPacked*v=A.fv+np_*2;assertf(np_<npMax,"too many faces");np_++;for(int i=0;i<4;i++)vset(v,i,F(p[i][0]),F(p[i][2]),F(p[i][1]),c,(int)(uv[i][0]*32),(int)(uv[i][1]*32));
}
static void quad(int mat,int shape,const float p[4][3],const float uv[4][2],uint32_t c,float most){
  assertf(nf<NFACE,"too many faces");Face*f=&A.face[nf++];f->mat=mat;f->shape=shape;f->v=np_;f->cx=f->cy=f->cz=0;piece(p,uv,c);for(int i=0;i<4;i++){f->cx+=p[i][0]*.25f;f->cy+=p[i][1]*.25f;f->cz+=p[i][2]*.25f;}
  f->r=0;for(int i=0;i<4;i++){float a=p[i][0]-f->cx,b=p[i][1]-f->cy;f->r=maxf(f->r,sqrtf(a*a+b*b));}
  float a[3],b[3];for(int i=0;i<3;i++){a[i]=p[1][i]-p[0][i];b[i]=p[2][i]+p[3][i]-p[0][i]-p[1][i];}f->nx=a[1]*b[2]-a[2]*b[1];f->ny=a[2]*b[0]-a[0]*b[2];f->nz=a[0]*b[1]-a[1]*b[0];
  float dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],L=sqrtf(dx*dx+dy*dy),ex=p[2][0]-p[0][0],ey=p[2][1]-p[0][1],M=sqrtf(ex*ex+ey*ey);int n=clampi((int)ceilf(L/most),1,6),m=clampi((int)ceilf(M/most),1,6);f->n=n*m>1?n*m:0;
  if(f->n)for(int j=0;j<m;j++)for(int i=0;i<n;i++){float q[4][3],w[4][2];for(int k=0;k<4;k++){float u=(float)(i+(k&1))/n,v=(float)(j+(k>>1))/m;for(int a=0;a<3;a++)q[k][a]=(p[0][a]*(1-u)+p[1][a]*u)*(1-v)+(p[2][a]*(1-u)+p[3][a]*u)*v;for(int a=0;a<2;a++)w[k][a]=(uv[0][a]*(1-u)+uv[1][a]*u)*(1-v)+(uv[2][a]*(1-u)+uv[3][a]*u)*v;}piece(q,w,c);}
}
static int cmpf(const void*a,const void*b){return ((const Face*)a)->mat-((const Face*)b)->mat;}
// Ground beyond the outer wall is drawn 4 units low, so it can never show through the foot of the wall close to the camera
static int outside(float x,float y,float tx,float ty){
  if(tx<A.bx0||ty<A.by0||tx>A.bx1||ty>A.by1)return 1;float qx=absf(x-(A.bx0+A.bx1)*.5f)-((A.bx1-A.bx0)*.5f-A.br),qy=absf(y-(A.by0+A.by1)*.5f)-((A.by1-A.by0)*.5f-A.br);return qx>0&&qy>0&&qx*qx+qy*qy>(A.br+1)*(A.br+1);
}
extern void arena_record(void);
void arena_load(int id){
  memset(&A,0,sizeof A);memset(&T,0,sizeof T);A.id=id;nLent=0;uint8_t*base=A.raw=load_file("arena/%d.arn",id),*p=base;AHdr*h=(AHdr*)p;
#define NEXT(n) p+=((n)+15)&~15
  NEXT(sizeof(AHdr));A.indoor=h->indoor;A.water=h->water;A.bx0=h->b[0];A.by0=h->b[1];A.bx1=h->b[2];A.by1=h->b[3];A.br=h->rr;memcpy(A.farc,h->farc,16);
  uint32_t n[8];memcpy(n,h->n,32);A.nShape=n[0];A.nWall=n[1];A.nMesh=n[2];A.nScen=n[3];A.nKind=n[4];A.nBox=n[5];A.nWq=n[6];
  T.id=20+id;T.horizon=h->horizon;T.fog=color_from_packed32(h->fog);T.top=color_from_packed32(h->top);T.skyoff=h->skyoff;T.dark=ck(CK_NIGHT)&&!A.indoor;T.L=1000;if(T.dark){T.night=1;T.horizon=4;T.fog=RGB(0x2c3158);T.top=RGB(0x14306b);}
#define TK(f,t,k) A.f=(t*)p;NEXT(sizeof(t)*(k))
  TK(h,int16_t,BNG*BNG);TK(lev,uint8_t,BNT*BNT);TK(surf,uint8_t,128*128);TK(sh,Shape,A.nShape);TK(wall,BWall,A.nWall);uint8_t*mesh=p;NEXT(12*A.nMesh);TK(sc,BScen,A.nScen);A.kinds=(char(*)[12])p;NEXT(12*A.nKind);A.box=(float(*)[3])p;NEXT(12*A.nBox);A.spawn=(float(*)[3])p;NEXT(48);TK(wq,WQuad,A.nWq);A.mpal=(uint16_t*)p;A.mpx=p+512;
  { // the ground pictures are 700 KB, so they load in 17 pieces: with 4 MB there may be no single gap that big
    char q[24];sprintf(q,"arena/%d.til",id);int f=dfs_open(q);assertf(f>=0,"missing %s",q);for(int i=0;i<17;i++){int n=i<16?16*2592:BOUT*544;A.til[i]=lend(n);assertf(A.til[i],"out of memory (ground %d)",i);dfs_read(A.til[i],1,n,f);data_cache_hit_writeback(A.til[i],n);}dfs_close(f);}
  A.mat=load_file("arena/mat.bin");A.wave=load_file("arena/wave.bin");const char*hd=split>2?"h/":"";
  if(!A.indoor)T.sky=load_file(split>2?"sky/h%d.ci8":"sky/%d.ci8",T.horizon);T.crate=bb_load("%spick",hd);
  for(int k=0;k<A.nKind;k++)A.kbb[k]=bb_load("%s%s",hd,A.kinds[k]);int kk=0;for(int i=0;i<A.nScen;i++)while(kk<=A.sc[i].kind)A.kfirst[kk++]=i;while(kk<=A.nKind)A.kfirst[kk++]=A.nScen;
  // ground vertices
  // every tile keeps 4 corner vertices for the distance and 9 for close by; curved ones also have the full 25
  int tot=0,no=0;for(int k=0;k<256+BOUT;k++)A.tl[k]=0;for(int pass=0;pass<2;pass++){if(pass){A.gv=lend(tot*32);assertf(A.gv,"out of memory");memset(A.gv,0,tot*32);}tot=0;no=0;
  for(int t=0;t<256+144;t++){int in=t<256,tx=in?(t&15)+4:(t-256)%12*2,ty=in?(t>>4)+4:(t-256)/12*2,st=in?1:2,k=t;if(!in){if(tx>=4&&tx<20&&ty>=4&&ty<20)continue;k=256+no++;}
    float sz=in?64:128,mx=BORG+tx*64+sz/2,my=BORG+ty*64+sz/2;if(!pass){A.tc[k][0]=mx;A.tc[k][1]=my;int flat=1;for(int j=0;j<5;j++)for(int i=0;i<5;i++)if(absf(A.h[(ty*4+j*st)*BNG+tx*4+i*st]-A.h[ty*4*BNG+tx*4])>6)flat=0;A.tl[k]=in?A.lev[ty*BNT+tx]:flat?0:2;}
    A.go[k]=tot;for(int lv=0;lv<(A.tl[k]==2?3:2);lv++){int N=lv==2?5:lv==1?3:2,e=4/(N-1);if(pass)for(int j=0;j<N;j++)for(int i=0;i<N;i++){int gx=tx*4+i*e*st,gy=ty*4+j*e*st;
        vset(A.gv+tot,j*N+i,F(BORG+gx*16)+(i==0?-2:i==N-1?2:0),A.h[gy*BNG+gx]-(outside(BORG+gx*16,BORG+gy*16,mx,my)?32:0),F(BORG+gy*16)+(j==0?-2:j==N-1?2:0),0xFFFFFFFF,i*e*504,j*e*504);}
      tot+=lv==2?13:lv==1?5:2;}}}
  // blocks and walls. Each face is lit once, from the north-west like the ground
  npMax=1300;A.face=malloc(NFACE*sizeof(Face));A.fv=muc(npMax*64);nf=np_=0;
  for(int k=0;k<A.nShape;k++){Shape*q=&A.sh[k];float x0=q->x0,x1=q->x1,y0=q->y0,y1=q->y1,a=q->ta,b=q->axis==1?q->tb:q->ta,c=q->axis==2?q->tb:q->ta,d=q->axis?q->tb:q->ta,W=x1-x0,D=y1-y0; // a NW, b NE, c SW, d SE
    int alx=q->axis?q->axis==1:W>=D;float fw=q->fit?32/(alx?D:W):1;
    float top[4][3]={{x0,y0,a},{x1,y0,b},{x0,y1,c},{x1,y1,d}},uv[4][2];float sl=sqrtf((q->tb-q->ta)*(q->tb-q->ta)+(alx?W*W:D*D));if(!q->axis)sl=alx?W:D;
    for(int i=0;i<4;i++){float u=(i&1),v=(i>>1);if(q->fit){uv[i][0]=(alx?u:v)*sl;uv[i][1]=(alx?v*D:u*W)*fw;}else{uv[i][0]=alx?v*D:u*W;uv[i][1]=(alx?u:v)*sl;if(q->ta>q->tb)uv[i][1]*=1;else uv[i][1]=sl-uv[i][1];}}
    float gx=q->axis==1?(q->tb-q->ta)/W:0,gy=q->axis==2?(q->tb-q->ta)/D:0,lt=(gx*.42f+gy*.40f+.81f)/sqrtf(1+gx*gx+gy*gy)/.81f;float most=q->fit?66:130;quad(q->mt,k,top,uv,shadec(q->tint,.42f+.58f*minf(1.1f,lt)),most);
    void side(float ax,float ay,float az,float bx,float by,float bz,float k_){float L=sqrtf((bx-ax)*(bx-ax)+(by-ay)*(by-ay)),zb=q->zb,H=maxf(1,maxf(az,bz)-maxf(zb,minf(arena_ground(ax,ay),arena_ground(bx,by))));float vs=H<44?32/H:1,m=maxf(az,bz);
      float P[4][3]={{ax,ay,az},{bx,by,bz},{ax,ay,zb},{bx,by,zb}},U[4][2]={{0,(q->axis?0:(m-az)*vs)},{L,(q->axis?0:(m-bz)*vs)},{0,(az-zb)*vs},{L,(bz-zb)*vs}};if(az<=zb+.1f)P[0][2]=zb;if(bz<=zb+.1f)P[1][2]=zb;quad(q->ms,k,P,U,shadec(q->tint,k_),most);}
    side(x1,y0,b,x0,y0,a,.90f);side(x0,y1,c,x1,y1,d,.72f);side(x0,y0,a,x0,y1,c,.97f);side(x1,y1,d,x1,y0,b,.64f);}
  float run=0;for(int i=0;i<A.nWall;i++){BWall*w=&A.wall[i];float dx=w->bx-w->ax,dy=w->by-w->ay,L=sqrtf(dx*dx+dy*dy),nx=dy/L,ny=-dx/L,k=.80f+.17f*(nx*.42f+ny*.40f)*1.7f,H=maxf(8,(w->ta+w->tb-w->ga-w->gb)*.5f-8),vs=32/H,u0=run,u1=run+L; // points run clockwise, so outward is (dy,-dx)
    float P[4][3]={{w->ax,w->ay,w->ta},{w->bx,w->by,w->tb},{w->ax,w->ay,w->ga},{w->bx,w->by,w->gb}},U[4][2]={{u0,0},{u1,0},{u0,(w->ta-w->ga)*vs},{u1,(w->tb-w->gb)*vs}};quad(w->face,-1,P,U,shadec(0xFFFFFFFF,k),33);
    float B[4][3]={{w->bx,w->by,w->gb+10},{w->ax,w->ay,w->ga+10},{w->bx,w->by,w->gb-4},{w->ax,w->ay,w->ga-4}},UB[4][2]={{u1,20},{u0,20},{u1,32},{u0,32}};quad(w->face,-3,B,UB,0x9098A0FF,66);
    BWall*pv=&A.wall[(i+A.nWall-1)%A.nWall],*nt=&A.wall[(i+1)%A.nWall];float ma[2],mb[2];
    void mit(BWall*a,BWall*b,float*o){float ax=a->bx-a->ax,ay=a->by-a->ay,bx=b->bx-b->ax,by=b->by-b->ay,la=sqrtf(ax*ax+ay*ay),lb=sqrtf(bx*bx+by*by),x=ay/la+by/lb,y=-ax/la-bx/lb,l=sqrtf(x*x+y*y);o[0]=x/l*13;o[1]=y/l*13;}
    mit(pv,w,ma);mit(w,nt,mb);float Q[4][3]={{w->ax+ma[0],w->ay+ma[1],w->ta},{w->bx+mb[0],w->by+mb[1],w->tb},{w->ax,w->ay,w->ta},{w->bx,w->by,w->tb}},V[4][2]={{u0,0},{u1,0},{u0,32},{u1,32}};{int f0=nf;quad(w->top,-2,Q,V,0xFFFFFFFF,66);for(int j=f0;j<nf;j++){A.face[j].nx=-nx;A.face[j].ny=-ny;}}run=fmodp(run+L,32);}
  A.nFace=nf;A.face=realloc(A.face,nf*sizeof(Face));A.fv=realloc(A.fv,np_*64);qsort(A.face,nf,sizeof(Face),cmpf);A.cv=muc(nf*64);for(int i=0;i<nf;i++)memcpy(A.cv+i*2,A.fv+A.face[i].v*2,64);data_cache_hit_writeback(A.cv,nf*64);
  // painted extras such as the big top
  A.mv=muc((A.nMesh+1)/2*32+32);for(int i=0;i<A.nMesh;i++){uint8_t*q=mesh+i*12;int16_t*s=(int16_t*)q;vset(A.mv,i,s[0],s[1],s[2],q[6]<<24|q[7]<<16|q[8]<<8|255,0,0);}
  // water surface and the land beyond the edge of the grid
  A.wv=muc((A.nWq+1)*64);for(int i=0;i<A.nWq;i++){WQuad*q=&A.wq[i];for(int k=0;k<4;k++){int x=q->x+(k&1)*q->s,y=q->y+(k>>1)*q->s;vset(A.wv+i*2,k,F(x),F(A.water),F(y),0xFFFFFFFF,(k&1)*q->s*16,(k>>1)*q->s*16);}}
  A.sv=muc(4*64);static const int16_t sk[4][4][2]={{{-256,-1800},{-256,2800},{-2300,-1800},{-2300,2800}},{{1280,2800},{1280,-1800},{3300,2800},{3300,-1800}},{{1280,-256},{-256,-256},{1280,-1800},{-256,-1800}},{{-256,1280},{1280,1280},{-256,2800},{1280,2800}}};
  static const uint8_t en[4][2]={{0,48},{96,48},{48,0},{48,96}};for(int i=0;i<4;i++)for(int k=0;k<4;k++)vset(A.sv+i*2,k,F(sk[i][k][0]),A.h[en[i][1]*BNG+en[i][0]]-4,F(sk[i][k][1]),A.farc[i],0,0);
  data_cache_hit_writeback(A.gv,tot*32);data_cache_hit_writeback(A.fv,np_*64);data_cache_hit_writeback(A.mv,(A.nMesh+1)/2*32+32);data_cache_hit_writeback(A.wv,(A.nWq+1)*64);data_cache_hit_writeback(A.sv,256);
  int r=0,g=0,b=0;for(int y=12;y<52;y++)for(int x=8;x<56;x++){uint16_t c=A.mpal[A.mpx[y*64+x]];r+=c>>11&31;g+=c>>6&31;b+=c>>1&31;}float k=8.f/(40*48);A.mean=RGBA32((int)(r*k),(int)(g*k),(int)(b*k),255); // shows through any hairline gap
  index_build();arena_record();
}
void arena_free(void){
  if(!A.raw)return;rspq_wait();
  for(int i=0;i<17;i++)give(A.til[i]);give(A.gv);
  void*l[]={A.raw,A.mat,A.wave,A.face,A.fv,A.cv,A.mv,A.wv,A.sv,A.dl,T.sky,T.crate};for(int i=0;i<ARR(l);i++)if(l[i])free(l[i]);for(int i=0;i<A.nKind;i++)free(A.kbb[i]);kart_cache_return();memset(&A,0,sizeof A);memset(&T,0,sizeof T);
}
