/* Small ray marcher that renders the battle items. Each object is a distance function with painted colours. */
#include <math.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
static V v3(float x,float y,float z){return (V){x,y,z};}
static V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}static V mul(V a,float k){return v3(a.x*k,a.y*k,a.z*k);}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static float len(V a){return sqrtf(dot(a,a));}static V nrm(V a){return mul(a,1/(len(a)+1e-9f));}
static float mx(float a,float b){return a>b?a:b;}static float mn(float a,float b){return a<b?a:b;}static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static float smin(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h);}
static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static V rx(V p,float a){float c=cosf(a),s=sinf(a);return v3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}static V ry(V p,float a){float c=cosf(a),s=sinf(a);return v3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}static V rz(V p,float a){float c=cosf(a),s=sinf(a);return v3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
static float rbox(V p,V b,float r){V q=v3(fabsf(p.x)-b.x+r,fabsf(p.y)-b.y+r,fabsf(p.z)-b.z+r);return len(v3(mx(q.x,0),mx(q.y,0),mx(q.z,0)))+mn(mx(q.x,mx(q.y,q.z)),0)-r;}
static float ell(V p,V r){float k0=len(v3(p.x/r.x,p.y/r.y,p.z/r.z)),k1=len(v3(p.x/(r.x*r.x),p.y/(r.y*r.y),p.z/(r.z*r.z)));return k0*(k0-1)/(k1+1e-9f);}
static float cyl(V p,float r,float h,float e){float dx=sqrtf(p.x*p.x+p.z*p.z)-r+e,dy=fabsf(p.y)-h+e;return mn(mx(dx,dy),0)+len(v3(mx(dx,0),mx(dy,0),0))-e;}
static float caps(V p,V a,V b,float r){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-r;}
static float h1(float n){n=sinf(n)*43758.5453f;return n-floorf(n);}
static float n3(V p){V i=v3(floorf(p.x),floorf(p.y),floorf(p.z)),f=sub(p,i);f=v3(f.x*f.x*(3-2*f.x),f.y*f.y*(3-2*f.y),f.z*f.z*(3-2*f.z));float r=0;for(int k=0;k<8;k++){float X=i.x+(k&1),Y=i.y+(k>>1&1),Z=i.z+(k>>2);r+=h1(X*127.1f+Y*311.7f+Z*74.7f)*(k&1?f.x:1-f.x)*(k&2?f.y:1-f.y)*(k&4?f.z:1-f.z);}return r;}
static V C(int h){return v3((h>>16&255)/255.f,(h>>8&255)/255.f,(h&255)/255.f);}static V mix(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
static int OBJ;static float A0,A1,A2;static V PCOL_;
static V loc(V p){p=ry(p,A1);p=rx(p,A0);p=rz(p,A2);return p;}
/* returns the distance and, when asked, colour / gloss / glow */
static float map(V q,V*col,float*gl,float*em){V p=loc(q);float d=9;if(gl)*gl=.35f;if(em)*em=0;
  switch(OBJ){
  case 0:{ /* basketball: pebbled rubber with sunken black seams */
    float r=len(p);V n=mul(p,1/(r+1e-6f));float a=fabsf(n.x),b=fabsf(n.y),c=1;for(int s=-1;s<=1;s+=2){float k=len(sub(n,nrm(v3(0,s*1.f,.0f))));c=mn(c,fabsf(k-.92f));}
    float m=mn(mn(a,b),c),g=ss(.05f,.018f,m);d=r-.93f+g*.03f-.006f*n3(mul(p,24));if(col){*col=mix(mix(C(0xe8701c),C(0xf79340),n3(mul(p,5))),C(0x2a120c),g);*col=mul(*col,.93f+.14f*n3(mul(p,24)));*gl=.28f*(1-g);}break;}
  case 1:{ /* bar of soap with a stamped oval, suds and bubbles */
    V u=v3(p.x,p.y*(1+.12f*p.x*p.x),p.z);float b=rbox(u,v3(.86f,.34f,.56f),.24f);float ov=ell(sub(p,v3(0,.40f,0)),v3(.52f,.12f,.30f));float st=mx(b,-ov);
    float w=0;for(int k=0;k<5;k++){V c=v3(-.3f+.15f*k,.28f,.11f*sinf(k*1.9f));w=mx(w,ss(.055f,.03f,fabsf(p.z-.10f*sinf(p.x*9))*(fabsf(p.x)<.33f?1:9)));}
    float fo=9;static const float fb[11][4]={{-.70f,-.24f,.46f,.17f},{-.46f,-.29f,.56f,.14f},{-.2f,-.31f,.60f,.12f},{.62f,-.26f,.48f,.18f},{.36f,-.30f,.58f,.13f},{.82f,-.27f,.2f,.15f},{-.86f,-.27f,.14f,.15f},{.55f,.34f,.30f,.13f},{.72f,.30f,.12f,.10f},{.42f,.37f,.44f,.09f},{.08f,-.32f,.61f,.10f}};
    for(int k=0;k<11;k++)fo=smin(fo,len(sub(p,v3(fb[k][0],fb[k][1],fb[k][2])))-fb[k][3],.05f);
    float bu=9;static const float bb[4][4]={{.74f,.66f,.05f,.13f},{.44f,.84f,-.1f,.085f},{.90f,.46f,.3f,.08f},{-.80f,.50f,.1f,.10f}};for(int k=0;k<4;k++)bu=mn(bu,len(sub(p,v3(bb[k][0],bb[k][1],bb[k][2])))-bb[k][3]);
    d=mn(st,mn(fo,bu));if(col){if(d==st){V q2=mix(C(0xff8fb8),C(0xffb9d2),.5f+.5f*sinf(p.x*5+3*n3(mul(p,2.2f))));*col=mix(q2,C(0xffe3ee),ov<.02f?.45f+.4f*w:0);*gl=.75f;}else if(d==fo){*col=C(0xf6fbff);*gl=.5f;}else{*col=C(0xaee4ff);*gl=1;*em=.12f;}}break;}
  case 2:{ /* chocolate bar: foil peeled back, plain purple and gold wrapper */
    float body=9,bar=rbox(sub(p,v3(0,.0f,0)),v3(.52f,.98f,.13f),.05f);float gx=fabsf(fmodf(p.x+.52f+5.2f,.346f)-.173f),gy=fabsf(fmodf(p.y+5.f+.02f,.33f)-.165f);float seg=mn(.173f-gx,.165f-gy),lift=ss(.0f,.06f,seg)*.075f;float choc=mx(bar-lift*(p.z>0),-(p.y-.02f));
    V bi=sub(p,v3(.55f,1.0f,0));float bite=mn(len(bi)-.24f,len(sub(p,v3(.22f,1.08f,0)))-.16f);choc=mx(choc,-bite);
    float zig=.02f*sinf(p.x*26)+.10f*sinf(p.x*3+1);float wr=rbox(p,v3(.57f,1.02f,.19f),.06f);wr=mx(wr,p.y-.14f-zig);float foil=mx(rbox(p,v3(.555f,1.0f,.175f),.05f)-.012f*n3(mul(p,11)),p.y-.30f-zig*1.4f);body=mn(choc,mn(wr,foil));d=body;
    if(col){if(d==choc){float in=bite<.02f?1:0;*col=mix(mul(mix(C(0x6b3414),C(0x86461d),n3(mul(p,4))),.72f+.42f*ss(0,.07f,seg)),C(0xb0713c),in*.6f);*gl=.55f;}else if(d==wr){*col=C(0x5a2a9c);if(p.z>.05f){if(fabsf(p.y+.42f)<.27f)*col=C(0xf7c23c);if(fabsf(p.y+.42f)<.23f)*col=C(0x7a3cc4);float sx=p.x,sy=p.y+.42f,a=atan2f(sy,sx),r=sqrtf(sx*sx+sy*sy);if(r<.11f+.06f*cosf(5*a-1.57f))*col=C(0xffe9a8);if(p.y<-.86f&&p.y>-.93f)*col=C(0xf7c23c);}*gl=.7f;}else{*col=mix(C(0xc9d3e4),C(0xffffff),n3(mul(p,9)));*gl=1;}}break;}
  case 3:{ /* soft drink can: own label, orange fizz */
    float r=.50f;float y=p.y;float neck=y>.70f?(y-.70f)*.55f:y<-.76f?(-.76f-y)*.6f:0;float R=r-neck;float side=sqrtf(p.x*p.x+p.z*p.z)-R;float cap=fabsf(y)-.92f;float b=mn(mx(side,cap),0)+len(v3(mx(side,0),mx(cap,0),0));V t=sub(p,v3(0,.92f,0));float dish=cyl(t,.345f,.05f,.02f);b=mx(b*.85f,-dish);float tab=mn(rbox(sub(p,v3(0,.915f,.10f)),v3(.085f,.022f,.15f),.02f),cyl(sub(p,v3(0,.90f,-.0f)),.05f,.03f,.01f));float hole=len(v3(p.x,0,(p.z+.17f)))-.095f;
    d=mn(b,tab);if(col){if(d==tab){*col=C(0xe9eef6);*gl=1;}else if(y>.88f||y<-.88f){*col=hole<0&&y>.8f?C(0x15181f):mix(C(0xaeb8c6),C(0xf4f7fb),n3(mul(p,6)));*gl=1;}else if(y>.735f||y<-.795f){*col=C(0xdfe6f0);*gl=1;}
      else{float a=atan2f(p.x,p.z),w=.17f*sinf(a*2+.5f);*col=y>.12f+w?C(0xff5a1f):y>.03f+w?C(0xfff4d0):C(0xffb01e);float bx=a*.5f,by=y-.36f;/* a bolt */ if(fabsf(a)<1.1f){float q=by+.02f;int in=(q>-.02f&&q<.26f&&bx>-.13f+(.26f-q)*.32f-.02f&&bx<.05f+(.26f-q)*.32f)||(q<=.06f&&q>-.27f&&bx<.10f+(q)*.55f&&bx>-.06f+(q)*.18f);if(in)*col=C(0xffffff);}
        for(int k=0;k<9;k++){float ca=-2.6f+k*.66f,cy=-.30f-.32f*h1(k+3.f),rr=.05f+.05f*h1(k+9.f);float da=a-ca;if(sqrtf(da*da*.25f+(y-cy)*(y-cy))<rr)*col=C(0xffd86a);}*gl=.85f;}}break;}
  case 4:{ /* high-top basketball shoe, toe to the right */
    float bz=.27f-.05f*ss(.2f,.9f,fabsf(p.x));float sx_=p.x-cl(p.x,-.52f,.56f),so2=sqrtf(sx_*sx_+p.z*p.z)-.315f+.03f*ss(.1f,-.35f,p.x)*ss(-.6f,-.1f,p.x),sy_=fabsf(p.y+.62f-.05f*ss(.45f,.95f,p.x))-(.125f+.02f*ss(-.1f,-.6f,p.x))+.04f,so3=so2+.04f;float sole=mn(mx(so3,sy_),0)+len(v3(mx(so3,0),mx(sy_,0),0))-.04f;float foot=ell(sub(p,v3(.34f,-.36f,0)),v3(.56f,.27f,.28f));foot=smin(foot,ell(sub(p,v3(-.38f,-.30f,0)),v3(.46f,.34f,.28f)),.12f);
    float ank=caps(v3(p.x,p.y,p.z*1.05f),v3(-.40f,-.20f,0),v3(-.50f,.52f,0),.30f);ank=mx(ank,p.y-.62f+.10f*p.x);float hol=caps(p,v3(-.46f,.40f,0),v3(-.52f,.95f,0),.215f);float up=smin(foot,ank,.16f);up=mx(up,-hol);up=mx(up,-(p.y+.55f));
    float ton=caps(p,v3(-.14f,-.02f,0),v3(-.23f,.74f,0),.12f);ton=mx(ton,-hol-.02f);float lace=9;for(int k=0;k<5;k++){float t=k/4.f;V c=v3(-.02f-.17f*t+.13f*(1-t),-.08f+.56f*t,0);lace=mn(lace,caps(p,add(c,v3(.0f,0,.19f)),add(c,v3(.07f,.05f,-.19f)),.035f));}
    d=mn(sole,mn(up,mn(ton,lace)));if(col){if(d==sole){*col=p.y<-.68f?C(0xe23b2e):C(0xf8f6f0);if(p.y>-.62f&&p.y<-.585f)*col=C(0x1d2a5e);*gl=.3f;}else if(d==lace){*col=C(0xffffff);*gl=.2f;}else if(d==ton){*col=C(0x24397f);*gl=.2f;}else{*col=C(0xd62f2a);if(p.x>.44f)*col=C(0xf4f1ea);if(p.y>.36f)*col=C(0x1f3278);if(p.x<-.52f&&p.y<-.14f)*col=C(0x1f3278);
        /* Lu's number 7 on the ankle and three eyelets */{float ax=p.x+.45f,ay=p.y-.09f;if((fabsf(ax)<.135f&&ay>.125f&&ay<.20f)||(ay<=.16f&&ay>-.20f&&fabsf(ax-.085f+(.16f-ay)*.42f)<.045f))*col=C(0xffffff);for(int k=0;k<3;k++){float ex=p.x+.06f-.12f*(1-k*.5f)+.06f*k,ey=p.y+.12f-.17f*k;if(ex*ex+ey*ey<.0011f)*col=C(0xfff4d8);}}float st=mn(fabsf(p.x-.44f),fabsf(p.y-.36f));if(st<.018f)*col=C(0xfff4d8);*gl=.42f;}}break;}
  case 5:{ /* balaclava on a head shape */
    V h=p;float top=ell(sub(h,v3(0,.10f,-.02f)),v3(.70f,.82f,.74f));float jaw=ell(sub(h,v3(0,-.38f,.10f)),v3(.52f,.46f,.56f));float neck=mx(cyl(sub(h,v3(0,-.78f,-.04f)),.47f,.24f,.05f),0);float b=smin(smin(top,jaw,.22f),neck,.12f);float nose=ell(sub(h,v3(0,-.17f,.74f)),v3(.12f,.17f,.13f));b=smin(b,nose,.12f);
    float a=atan2f(h.x,h.z);float rib=h.y<-.60f?.018f*sinf(a*34):.010f*sinf(h.y*44)*fabsf(sinf(a*26));b-=rib;float ex=fabsf(h.x),sl=0;if(h.z>0){V e=v3(h.x/.50f,(h.y-.10f)/.185f,0);sl=powf(fabsf(e.x),3)+powf(fabsf(e.y),3);}int hole=h.z>.2f&&sl<1,rim=h.z>.2f&&sl<1.7f;d=b+(hole?.05f:rim?-.02f:0);d*=.8f;
    if(col){if(hole){*col=C(0xf0b88e);float dx=(ex-.24f)/.155f,dy=(h.y-.09f)/.125f,r=dx*dx+dy*dy;if(r<1){*col=C(0xffffff);float px=(h.x-(h.x>0?.24f:-.24f)-.03f)/.07f,py=(h.y-.075f)/.085f;if(px*px+py*py<1)*col=C(0x20130f);float gx=px+.35f,gy=py-.4f;if(gx*gx+gy*gy<.10f)*col=C(0xffffff);}if(h.y>.17f)*col=mix(*col,C(0x7a4a2c),(h.y>.185f&&h.y<.235f+.0f&&ex>.10f&&ex<.40f)?.9f:0);*gl=.15f;}
      else{*col=mul(rim?C(0x6a7290):C(0x3c4362),.80f+.45f*n3(mul(h,13)));if(h.y<-.60f)*col=mul(C(0x4c5478),.75f+.4f*(.5f+.5f*sinf(a*34)));*gl=.12f;}}break;}
  case 6:{ /* balloon */
    V h=p;float b=ell(sub(h,v3(0,.12f,0)),v3(.70f,.80f-.12f*0,.70f));float cone=caps(h,v3(0,-.40f,0),v3(0,-.70f,0),.10f);b=smin(b,cone,.30f);float kn=mx(caps(h,v3(0,-.80f,0),v3(0,-.74f,0),.085f),0);d=mn(b,kn);if(col){*col=d==kn?mul(PCOL_,.75f):PCOL_;*gl=1.35f;*em=.10f;}break;}
  case 7:{ /* winner's cup: turned bowl, stem and plinth, two curled handles, a star on the front */
    float r=sqrtf(p.x*p.x+p.z*p.z),y=p.y;float br=y>-.06f?.50f+.10f*ss(.35f,.9f,y):.50f*sqrtf(mx(0,1-powf((-.06f-y)/.42f,2)));float bowl=mx((r-br)*.72f,mx(y-.80f,-.48f-y));bowl=mx(bowl,-mx((r-br+.07f)*.8f,.10f-y));
    float rim=len(v3(r-.60f,y-.80f,0))-.045f,stem=mx(r-(.075f+.20f*ss(-.44f,-.70f,y)+.10f*ss(-.40f,-.34f,y)),mx(y+.34f,-.70f-y)),knob=len(v3(r-.10f,y+.52f,0))-.05f,base=cyl(sub(p,v3(0,-.80f,0)),.40f,.115f,.03f);
    float h=9;for(int k=-1;k<=1;k+=2){V q=v3(p.x*k-.60f,y-.30f,p.z);float a=atan2f(q.y,q.x),R=.27f;float t=len(v3(sqrtf(q.x*q.x+q.y*q.y)-R,q.z,0))-.052f;(void)a;h=mn(h,mx(t,-(p.x*k-.50f)));}
    d=mn(mn(bowl,rim),mn(mn(stem,knob),mn(base,h)));if(col){*col=PCOL_;*gl=1.0f;*em=.06f;if(d==base){*col=C(0x2a1c18);*gl=.6f;if(p.z>.2f&&fabsf(p.x)<.24f&&fabsf(y+.80f)<.06f)*col=PCOL_;}
      else if(d==bowl&&p.z>0){float a=atan2f(y-.26f,p.x),rr=sqrtf(p.x*p.x+(y-.26f)*(y-.26f));if(rr<.17f+.085f*cosf(5*a-7.854f)){*col=add(mul(PCOL_,.45f),v3(.5f,.5f,.5f));*em=.25f;}else if(rr<.31f&&rr>.285f)*col=mul(PCOL_,.62f);}if(d==bowl&&fabsf(y-.62f)<.02f)*col=mul(PCOL_,.62f);}break;}
  case 8:{ /* fat glowing star */
    float an=atan2f(p.y,p.x)+1.5708f,r=sqrtf(p.x*p.x+p.y*p.y);float k=6.2832f/5;an=fabsf(fmodf(an+31.416f+k*.5f,k)-k*.5f);V q=v3(r*cosf(an),r*sinf(an),0);float ax=.86f,bx=.40f*cosf(k*.5f),by=.40f*sinf(k*.5f);float ex=bx-ax,ey=by,l=sqrtf(ex*ex+ey*ey);float e=((q.x-ax)*ey-(q.y)*ex)/l;float th=.30f*cl(-e/.42f,0,1);d=mx(e,fabsf(p.z)-th-.05f)*.62f-.05f;
    if(col){*col=mix(PCOL_,v3(1,1,1),.25f*cl(-e*2.2f,0,1));*gl=.9f;*em=.34f;}break;}
  case 9:{ /* ringed planet with cloud bands */
    float b=len(p)-.60f;V q=rx(rz(p,.42f),.30f);float r=sqrtf(q.x*q.x+q.z*q.z);float ring=mx(fabsf(q.y)-.018f,fabsf(r-.90f)-.15f);d=mn(b,ring*.8f);if(col){if(d==b){float w=sinf(q.y*17+1.3f*n3(mul(p,3)));*col=mix(PCOL_,mix(v3(1,.95f,.9f),PCOL_,.35f),ss(-.2f,.6f,w));*gl=.45f;*em=.14f;}else{*col=mix(C(0xffd9a0),C(0xc79cff),.5f+.5f*sinf(r*60));*gl=.8f;*em=.22f;}}break;}
  case 10:{ /* sleepy crescent moon */
    float b=len(p)-.84f,cut=sqrtf((p.x-.40f)*(p.x-.40f)+(p.y-.16f)*(p.y-.16f))-.66f;d=mx(b,-cut);d*=.8f;if(col){float cr=n3(mul(p,4.2f));*col=mix(C(0xffe9b0),C(0xe8b85c),ss(.55f,.8f,cr)*.7f);*gl=.3f;*em=.26f;if(p.z>0){float ex=p.x+.52f,ey=p.y-.04f;if(fabsf(sqrtf(ex*ex+ey*ey)-.10f)<.022f&&ey<.02f){*col=C(0x4a2c50);*em=0;}float mxx=p.x+.40f,my=p.y+.30f;if(fabsf(sqrtf(mxx*mxx+my*my)-.13f)<.022f&&my<-.03f){*col=C(0x4a2c50);*em=0;}}}break;}
  }
  return d;}
void render(int obj,float a0,float a1,float a2,float pr,float pg,float pb,float zoom,float cx,float cy,int W,int H,uint8_t*out){
  OBJ=obj;A0=a0;A1=a1;A2=a2;PCOL_=v3(pr,pg,pb);V L=nrm(v3(-.55f,.75f,.62f)),L2=nrm(v3(.8f,.1f,.35f));
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float u=(x+.5f-W*.5f)/(W*.5f)*zoom+cx,v=-(y+.5f-H*.5f)/(W*.5f)*zoom+cy;V o=v3(u,v,3),dr=v3(0,0,-1);float t=0;int hit=0;uint8_t*q=out+(y*W+x)*4;
    for(int k=0;k<160;k++){float d=map(add(o,mul(dr,t)),0,0,0);if(d<.0012f){hit=1;break;}t+=d*.8f;if(t>6)break;}
    if(!hit){q[0]=q[1]=q[2]=q[3]=0;continue;}V p=add(o,mul(dr,t));V c;float gl,em;map(p,&c,&gl,&em);const float e=.0022f;
    V n=nrm(v3(map(add(p,v3(e,0,0)),0,0,0)-map(sub(p,v3(e,0,0)),0,0,0),map(add(p,v3(0,e,0)),0,0,0)-map(sub(p,v3(0,e,0)),0,0,0),map(add(p,v3(0,0,e)),0,0,0)-map(sub(p,v3(0,0,e)),0,0,0)));
    float sh=1,s=.03f;for(int k=0;k<34;k++){float d=map(add(p,mul(L,s)),0,0,0);sh=mn(sh,9*d/s);s+=cl(d,.02f,.2f);if(sh<.02f||s>2.5f)break;}sh=cl(sh,0,1);
    float ao=0;for(int k=1;k<=5;k++){float h=.05f*k;ao+=(h-map(add(p,mul(n,h)),0,0,0))/(1<<k);}ao=cl(1-2.4f*ao,0,1);
    float df=cl(dot(n,L),0,1)*sh,sky=.5f+.5f*n.y,fr=powf(1-cl(n.z,0,1),3);V h=nrm(add(L,v3(0,0,1)));float sp=powf(cl(dot(n,h),0,1),gl>.6f?70:26)*gl*sh;float bk=cl(dot(n,L2),0,1);
    V r=mul(c,(.30f+.24f*sky)*ao+.86f*df+.12f*bk*ao+em);r=add(r,mul(v3(1,.97f,.88f),sp*.95f));r=add(r,mul(v3(.55f,.72f,1),fr*.22f*ao*(.4f+gl)));
    float rr[3]={r.x,r.y,r.z};for(int k=0;k<3;k++){float z=rr[k];z=z>.78f?.78f+(1-expf(-(z-.78f)/.24f))*.22f:z;q[k]=(uint8_t)(cl(z,0,1)*255);}q[3]=255;}
}
