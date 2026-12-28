// Battle mode drawing. Included at the end of render.c, so it shares the race renderer's camera, billboards and glows.
static rspq_block_t*bGrid[4];static bool sheer[96];static float zoneZ;
// Texture loads for the ground and walls, written once as raw RDP commands: 88 bytes each. As recorded blocks they took 350 KB,
// which a console without the Expansion Pak doesn't have to spare.
static void loader(uint32_t*o,const void*p,int texels,int w,int shift,int mask){ // 16-colour palette at p, w x w pixels at `texels` bytes after it
  uint32_t a=PhysicalAddr(p),n=w*w/4,line=w/16,dxt=(2048+w/16-1)/(w/16);uint32_t wrap=mask?mask<<14|mask<<4:1<<19|1<<9;(void)n;
  const uint32_t c[22]={0xE7000000,0,0xE6000000,0,0xE8000000,0, 0xFD1000FF,a, 0xF5804300,0x07080200, 0xF0000000,0x0703C000, 0xFD100000|(w/4-1),a+texels, 0xF5100000,0x02080200,
    0xF3000000,0x02000000|(n-1)<<12|dxt, 0xF5400000|line<<9,wrap|shift<<10|shift, 0xF2000000,(w-1)<<14|(w-1)<<2};memcpy(o,c,88);
}
static inline void load_hi(int k){rdpq_exec(A.dl+k*22,88);}static inline void load_lo(int k){rdpq_exec(A.dl+(256+k)*22,88);}static inline void load_mat(int m){rdpq_exec(A.dl+(512+BOUT+m)*22,88);}
void arena_record(void){
  uint32_t*mh=(uint32_t*)A.mat;A.nMat=mh[0];A.dl=memalign(16,(512+BOUT+A.nMat)*88);assertf(A.dl,"out of memory");
  for(int k=0;k<256+BOUT;k++){int in=k<256;uint8_t*t=in?A.til[k>>4]+(k&15)*2592:A.til[16]+(k-256)*544;if(in)loader(A.dl+k*22,t,32,64,0,0);loader(A.dl+(256+k)*22,t,32+(in?2048:0),32,1,0);}
  for(int i=0;i<A.nMat;i++){int w=((uint16_t*)&mh[5+i*2])[0];loader(A.dl+(512+BOUT+i)*22,(uint8_t*)A.mat+mh[4+i*2],32,w,0,w==64?6:5);}
#ifdef DEV_DUMP
  for(int q=0;q<3;q++){uint32_t*r=A.dl+(q==0?5:q==1?261:512+BOUT+3)*22;for(int i=0;i<22;i++)debugf("%08lx%s",r[i],i%8==7||i==21?"\n":" ");}
#endif
  data_cache_hit_writeback(A.dl,(512+BOUT+A.nMat)*88);
  tri_blocks();if(!bGrid[0]){
    rspq_block_begin();t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_sync();bGrid[0]=rspq_block_end();
    rspq_block_begin();for(int r=0;r<4;r++)for(int i=0;i<4;i++){int a=r*5+i;if((r+i)&1){t3d_tri_draw(a,a+1,a+5);t3d_tri_draw(a+1,a+6,a+5);}else{t3d_tri_draw(a,a+1,a+6);t3d_tri_draw(a,a+6,a+5);}}t3d_tri_sync();bGrid[2]=rspq_block_end();
    rspq_block_begin();for(int r=0;r<2;r++)for(int i=0;i<2;i++){int a=r*10+i*2;t3d_tri_draw(a,a+2,a+12);t3d_tri_draw(a,a+12,a+10);}t3d_tri_sync();bGrid[1]=rspq_block_end();}
}
static float bslope[4],bcz[4];static BK*beye[4];
static void bcamera(int seat,BK*me,int split_){
  int q=VW<200;float a=me->cam;cdx=fm_cosf(a);cdy=fm_sinf(a);float back=q?47:split_?44:48,hh=q?34:split_?31:35.5f;
  float g0=arena_ground(me->x,me->y),up=me->z-arena_support(me->x,me->y,me->z,NULL,NULL),h1=arena_support(me->x+cdx*70,me->y+cdy*70,me->z+14,NULL,NULL),sl=clampf((h1-me->z+up)/70,-.42f,.42f)*(up>4?.4f:1);
  if(beye[seat]!=me||count_>3.3f){bslope[seat]=sl;bcz[seat]=me->z;beye[seat]=me;}
  float dz=me->z-bcz[seat];bslope[seat]+=(sl-bslope[seat])*.09f;bcz[seat]+=dz*(dz>0&&up>3?.10f:.24f);if(dz<-26)bcz[seat]=me->z+26;if(dz>34)bcz[seat]=me->z-34;
  camx=me->x-back*cdx;camy=me->y-back*cdy;camz=bcz[seat]+hh-bslope[seat]*back*.62f;
  for(int i=1;i<=3;i++){float t=i/3.f,h=arena_ground(me->x-cdx*back*t,me->y-cdy*back*t)+9;float need=me->z+7+(h-me->z-7)/t;if(i==3)need=h+7;if(camz<need)camz=need;}(void)g0;
  camz=minf(camz,me->z+96);float look=maxf(me->z,bcz[seat]);cpitch=(q?.29f:split_?.24f:.305f)-bslope[seat]*.72f+maxf(0,(camz-look-hh)/back)*.62f;fm_sincosf(cpitch,&cps,&cpc);
#ifdef DEV_OVER
  {const float o[5]={DEV_OVER};camx=o[0];camy=o[1];camz=o[2];cdx=fm_cosf(o[3]);cdy=fm_sinf(o[3]);cpitch=o[4];fm_sincosf(cpitch,&cps,&cpc);}
#endif
}
static int seen(float x,float y,float r,float ratio,float sec){float mx=x-camx,my=y-camy,z=mx*cdx+my*cdy,l=absf(my*cdx-mx*cdy);zoneZ=z;return z>-r-10&&z<FAR_+r&&l-z*ratio<(r+14)*sec;}
static void tex_mode(void){
  rdpq_set_mode_standard();rdpq_mode_tlut(TLUT_RGBA16);rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_persp(true);rdpq_mode_zbuf(true,true);rdpq_mode_dithering(DITHER_SQUARE_SQUARE);
  rdpq_mode_combiner(RDPQ_COMBINER1((TEX0,0,SHADE,0),(0,0,0,1)));rdpq_mode_fog(RDPQ_FOG_STANDARD);rdpq_set_fog_color(fogc);
  t3d_light_set_ambient((uint8_t[4]){gtint[0],gtint[1],gtint[2],255});t3d_light_set_count(0);t3d_state_set_drawflags(T3D_FLAG_SHADED|T3D_FLAG_TEXTURED|T3D_FLAG_DEPTH);t3d_fog_set_range(FAR_*(A.indoor?.6f:.5f),FAR_*1.15f);t3d_fog_set_enabled(true);
}
#ifndef GTT
#define GTT 0
#endif
static void bworld(float ratio,float sec){
  // land past the edge of the map
  rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,SHADE),(0,0,0,1)));rdpq_mode_zbuf(true,true);rdpq_mode_fog(RDPQ_FOG_STANDARD);rdpq_set_fog_color(fogc);t3d_light_set_ambient((uint8_t[4]){gtint[0],gtint[1],gtint[2],255});t3d_light_set_count(0);t3d_fog_set_range(FAR_*.46f,FAR_*1.12f);t3d_fog_set_enabled(true);t3d_state_set_drawflags(T3D_FLAG_SHADED|T3D_FLAG_DEPTH);
  if(!A.indoor)for(int i=0;i<4;i++){t3d_vert_load(A.sv+i*2,0,4);t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_sync();gfx_tris+=2;}
  tex_mode();float near_=VW<200?120:VH<200?200:270,mid=VW<200?160:VH<200?250:360
#ifdef DEV_OVER
    *0+2000,near2=near_=2000
#endif
    ,lim=46*sec,lim2=92*sec;const float cx=camx,cy=camy,dx=cdx,dy=cdy,far_=FAR_;const uint8_t sect=VW<200;(void)sect;
  static const uint8_t nt[3]={2,8,32};
  for(int k=0;k<256+BOUT;k++){float mx=A.tc[k][0]-cx,my=A.tc[k][1]-cy,z=mx*dx+my*dy;int in=k<256;if(z<(in?-46:-92)||z>far_+40)continue;if(absf(my*dx-mx*dy)-z*ratio>(in?lim:lim2))continue;
    int l=A.tl[k],d=in?(l==0?z<64:l==1?z<mid*1.5f:z>mid?1:2):l==0?z<110:z>200?1:2;if(in&&z<near_)load_hi(k);else load_lo(k);static const uint8_t vo[3]={0,2,7},vn[3]={4,9,25};t3d_vert_load(A.gv+A.go[k]+vo[d],0,vn[d]);rspq_block_run(d==2?bGrid[2]:d?bTri[2]:bGrid[0]);gfx_tris+=nt[d];}SYNCS;
}
// Faces of one material sit next to each other in memory, so neighbours that are both in view go to the RSP in one load
static int runA=-1,runN;static void flush(void){if(runN){t3d_vert_load(A.cv+runA*2,0,runN*4);for(int i=0;i<runN;i++){int a=i*4;t3d_tri_draw(a,a+1,a+2);t3d_tri_draw(a+1,a+3,a+2);}t3d_tri_sync();gfx_tris+=runN*2;}runN=0;}
static void bface(int i){Face*f=&A.face[i]; // zoneZ is the distance seen() just worked out
  if(f->n&&zoneZ<f->r+70){flush();for(int i=1;i<=f->n;i++){t3d_vert_load(A.fv+(f->v+i)*2,0,4);t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_sync();}gfx_tris+=f->n*2;return;}
  if(runN&&(i!=runA+runN||runN==17))flush();if(!runN)runA=i;runN++;}
static int fvis(Face*f,float ratio,float sec){if(!seen(f->cx,f->cy,f->r,ratio,sec))return 0;return (camx-f->cx)*f->nx+(camy-f->cy)*f->ny+(camz-f->cz)*f->nz>0;}
static void bblocks(BK*me,float ratio,float sec){ // anything standing between the camera and its driver is left for later and drawn as glass
  for(int k=0;k<A.nShape;k++){Shape*q=&A.sh[k];sheer[k]=0;float t0=0,t1=1,dx=camx-me->x,dy=camy-me->y;int out=0;
    if(absf(dx)<1e-3f){if(me->x<q->x0-3||me->x>q->x1+3)out=1;}else{float a=(q->x0-3-me->x)/dx,b=(q->x1+3-me->x)/dx;t0=maxf(t0,minf(a,b));t1=minf(t1,maxf(a,b));}
    if(absf(dy)<1e-3f){if(me->y<q->y0-3||me->y>q->y1+3)out=1;}else{float a=(q->y0-3-me->y)/dy,b=(q->y1+3-me->y)/dy;t0=maxf(t0,minf(a,b));t1=minf(t1,maxf(a,b));}
    if(out||t0>=t1||maxf(q->ta,q->tb)<=me->z+4)continue;for(int i=0;i<4;i++){float t=t0+(t1-t0)*(i+.5f)/4,l=me->z+4+(camz-me->z-4)*t;if(shape_top(q,me->x+dx*t,me->y+dy*t)>l&&(q->zu<-900||l>q->zu-2)){sheer[k]=1;break;}}}
  int last=-1;for(int i=0;i<A.nFace;i++){Face*f=&A.face[i];if(f->shape>=0&&sheer[f->shape])continue;
    if(f->shape<0){if(!seen(f->cx,f->cy,f->r,ratio,sec))continue;if((f->shape==-1||f->shape==-3)&&(camx-f->cx)*f->nx+(camy-f->cy)*f->ny<=0)continue;if(f->shape==-2&&(camx-f->cx)*f->nx+(camy-f->cy)*f->ny<7)continue;}
    else if(!fvis(f,ratio,sec))continue;
    if(f->mat!=last){flush();load_mat(f->mat);last=f->mat;}bface(i);}flush();SYNCS;
}
static void bmesh(float ratio){if(!A.nMesh)return;rdpq_set_mode_standard();rdpq_mode_combiner(RDPQ_COMBINER1((0,0,0,SHADE),(0,0,0,1)));rdpq_mode_zbuf(true,true);rdpq_mode_fog(RDPQ_FOG_STANDARD);rdpq_set_fog_color(fogc);t3d_state_set_drawflags(T3D_FLAG_SHADED|T3D_FLAG_DEPTH);
  for(int i=0;i<A.nMesh;i+=64){int n=A.nMesh-i;if(n>64)n=64;int16_t*c=t3d_vertbuffer_get_pos(A.mv,i+n/2);float mx=c[0]/RS-camx,my=c[2]/RS-camy,z=mx*cdx+my*cdy;if(z<-90||z>FAR_+60||absf(my*cdx-mx*cdy)>z*ratio+130)continue;t3d_vert_load(A.mv+i/2,0,n);for(int k=0;k+3<n;k+=4){t3d_tri_draw(k,k+1,k+2);t3d_tri_draw(k,k+2,k+3);}t3d_tri_sync();gfx_tris+=n/2;}}
static void bwater(float ratio,float sec){if(!A.nWq)return;
  rdpq_set_mode_standard();rdpq_mode_filter(FILTER_BILINEAR);rdpq_mode_persp(true);rdpq_mode_zbuf(true,false);rdpq_mode_combiner(RDPQ_COMBINER1((TEX0,0,PRIM,ENV),(TEX0,0,PRIM,ENV)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_set_prim_color(RGBA32(90*tint[0]/255,60*tint[1]/255,45*tint[2]/255,150));rdpq_set_env_color(RGBA32(150*gtint[0]/255,225*gtint[1]/255,235*gtint[2]/255,44));
  t3d_fog_set_enabled(false);t3d_state_set_drawflags(T3D_FLAG_TEXTURED|T3D_FLAG_DEPTH);SYNCS;surface_t s=surface_make(A.wave,FMT_I4,32,32,16);rdpq_tex_upload(TILE0,&s,&(rdpq_texparms_t){.s={.repeats=REPEAT_INFINITE,.translate=fmodp(gt*4.1f,32)},.t={.repeats=REPEAT_INFINITE,.translate=fmodp(gt*2.3f+2*fm_sinf(gt*.8f)+32,32)}});
  for(int i=0;i<A.nWq;i++){WQuad*q=&A.wq[i];if(!seen(q->x+q->s*.5f,q->y+q->s*.5f,q->s*.71f,ratio,sec))continue;t3d_vert_load(A.wv+i*2,0,4);t3d_tri_draw(0,1,2);t3d_tri_draw(1,3,2);t3d_tri_sync();gfx_tris+=2;}
}
static void bsheer(float ratio,float sec){int any=0;for(int k=0;k<A.nShape;k++)any|=sheer[k];if(!any)return;
  tex_mode();rdpq_mode_fog(0);t3d_fog_set_enabled(false);rdpq_mode_combiner(RDPQ_COMBINER1((TEX0,0,SHADE,0),(0,0,0,PRIM)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_zbuf(true,false);rdpq_set_prim_color(RGBA32(255,255,255,92));
  int last=-1;for(int i=0;i<A.nFace;i++){Face*f=&A.face[i];if(f->shape<0||!sheer[f->shape]||!fvis(f,ratio,sec))continue;if(f->mat!=last){flush();load_mat(f->mat);last=f->mat;}bface(i);}flush();SYNCS;
}
static void bsky(void){
  float hz=CY-FY*tanf(cpitch)+FY*.075f;color_t mn=RGBA32(A.mean.r*gtint[0]/255,A.mean.g*gtint[1]/255,A.mean.b*gtint[2]/255,255);if(!A.indoor){sky_draw();rectc(VX,maxf(hz,VY),VW,VH,mn);return;}
  ui_mode();rdpq_mode_blender(0);rdpq_set_scissor(VX,VY,VX+VW,VY+VH);rectc(VX,VY,VW,VH,T.top);for(int i=0;i<7;i++){float hy=CY-FY*tanf(cpitch),y=hy-FY*(.62f-.075f*i);rectc(VX,y,VW,maxf(1,VH/150.f),RGB(0x2b3866));}rectc(VX,CY-FY*tanf(cpitch)-1,VW,VH,fogc);rectc(VX,maxf(hz,VY),VW,VH,mn);
}
void battle_view(int seat,BK*me,int vx,int vy,int vw,int vh){
  int sp=vh<200,q4=vw<200;VX=vx;VY=vy;VW=vw;VH=vh;T3DViewport*v=&vp[seat];clipL=vx;clipR=vx+vw;clipT=vy;clipB=vy+vh;FAR_=q4?640:sp?920:1400;
#ifdef DEV_OVER
  FAR_=2600;
#endif

  float fovy=q4?1.2f:sp?.98f:1.33f;FY=vh*.5f/tanf(fovy*.5f);FX=FY;CX=vx+vw*.5f;CY=vy+vh*.5f;bcamera(seat,me,sp);float nr=12,fr=FAR_+110;za=(fr+nr)/(fr-nr);zb=-2*fr*nr/(fr-nr);
  t3d_viewport_set_area(v,vx,vy,vw,vh);t3d_viewport_set_projection(v,fovy,nr,fr);T3DVec3 eye={{camx,camz,camy}},at={{camx+cdx*cpc*50,camz-cps*50,camy+cdy*cpc*50}},up={{0,1,0}};t3d_viewport_look_at(v,&eye,&at,&up);
  wRain=wCloud=wGust=wSet=0;for(int i=0;i<3;i++){static const float nt[3]={.40f,.45f,.72f};tint[i]=255;gtint[i]=T.dark?255*nt[i]:255;}fogc=T.fog;hzMin=0;
  uint32_t pt=get_ticks();(void)pt;float ratio=vw*.5f/FX,sec=sqrtf(1+ratio*ratio);
#ifdef DEV_OVER
  ratio=5;
#endif
  bsky();PR(0);t3d_frame_start();t3d_viewport_attach(v);t3d_matrix_push(mId);bworld(ratio,sec);PR(1);bblocks(me,ratio,sec);PR(2);bmesh(ratio);PR(7);bwater(ratio,sec);t3d_matrix_pop(1);PR(2);
  rdpq_set_scissor(vx,vy,vx+vw,vy+vh);float cz[NBK],sx_[NBK],sy_[NBK];
  // --- shadows
  glow_mode(spShadow);
  for(int i=0;i<nbk;i++){BK*c=&bk[i];cz[i]=-1;if(c->out||(c->hide>0&&c!=me))continue;cz[i]=proj(c->x,c->z,c->y,&sx_[i],&sy_[i]);if(c!=me&&(cz[i]<20||cz[i]>FAR_)){cz[i]=-1;continue;}float g=arena_support(c->x,c->y,c->z,NULL,NULL),sx,sy,z=proj(c->x,g,c->y,&sx,&sy);if(z<14)continue;float k=FY/z,lf=clampf((c->z-g)/50,0,.7f);blob(sx,sy-1.2f*k,8.6f*k*(1-lf*.4f),3.1f*k*(1-lf*.3f),zval(z,9),RGBA32(8,8,24,(int)(185*(1-lf))));}
  for(int i=0;i<nbk;i++)if(cz[i]>18&&bk[i].can>0){static const uint32_t rb[6]={0xff5a3c,0xffb01e,0xfff06a,0x6af08a,0x5ac8ff,0xe07aff};float k=FY/cz[i],pl=1+.14f*fm_sinf(gt*20);blob(sx_[i],sy_[i]-7*k,19*k*pl,18*k*pl,zval(cz[i],-6),RGA(rb[(int)(gt*13)%6],210));blob(sx_[i],sy_[i]-7*k,12*k*pl,11*k*pl,zval(cz[i],-5),RGBA32(255,255,235,130));}
  for(int i=0;i<A.nBox;i++)if(boxT[i]<=0){float*b=A.box[i],sx,sy,z=proj(b[0],b[2],b[1],&sx,&sy);if(z>16&&z<500){float k=FY/z;blob(sx,sy,6.5f*k,2*k,zval(z,6),RGBA32(10,12,36,120));}}
  for(int i=0;i<NBSHOT;i++)if(bshot[i].on){BShot*s=&bshot[i];float g=arena_support(s->x,s->y,s->z,NULL,NULL),sx,sy,z=proj(s->x,g,s->y,&sx,&sy);if(z>16&&z<600){float k=FY/z;blob(sx,sy,5.4f*k,1.7f*k,zval(z,6),RGBA32(8,10,36,130));}}
  PR(3);bb_mode(fogc);int n;
  for(int k=0;k<A.nKind;k++){n=0;for(int i=A.kfirst[k],e=A.kfirst[k+1];i<e;i++){BScen*o=&A.sc[i];float mx=o->x-camx,my=o->y-camy,z=mx*cdx+my*cdy;if(z<(o->rad>0?31:24)||z>FAR_||absf(my*cdx-mx*cdy)>z*ratio+o->size*.7f)continue;if(o->rad<=0&&z<70&&absf(my*cdx-mx*cdy)<26)continue;n=add(n,o->x,o->h,o->y,o->size,1,0,o->flip);}bb_draw(A.kbb[k],il,n);}
  n=0;for(int i=0;i<A.nBox;i++)if(boxT[i]<=0){float*b=A.box[i];if((b[0]-camx)*cdx+(b[1]-camy)*cdy<26)continue;n=add(n,b[0],b[2]+1+1.3f*fm_sinf(gt*3.4f+i),b[1],1.12f,0,((int)(gt*6)+i)&3,0);}bb_draw(T.crate,il,n);
  for(int t=0;t<3;t++){n=0;static const float sz[3]={12.5f,13.5f,13};for(int i=0;i<NBSHOT;i++){BShot*s=&bshot[i];if(!s->on||s->type!=t)continue;n=add(n,s->x,s->z+(t==BI_SOAP?4.4f:6.2f),s->y,sz[t],1,t==BI_BALL?(int)(s->spin)&7:t==BI_FOOTY?(int)(s->age*16)&7:0,0);}if(n)bb_draw(t==BI_BALL?bbBall:t==BI_FOOTY?icoPunt:bbSoap,il,n);}
  PR(4);// --- karts, with balaclavas for anyone carrying one
  for(int i=0;i<nbk;i++){BK*c=&bk[i];if(cz[i]<0)continue;if(c!=me&&cz[i]<33)continue;if(c->immune>0&&c->spin<=0&&c->can<=0&&((int)(gt*15)&1))continue;float km=ck(CK_TINY)?.55f:1,k=FY/cz[i]*km;if(sx_[i]+11*k<VX||sx_[i]-11*k>VX+VW)continue;
    float base=c->heading+(c->wheel*(c->slide?.19f:.27f)*minf(1,absf(c->v)/54)+c->slide*.38f)-atan2f(cdy,cdx)-fm_atan2f(sx_[i]-CX,FX)+(c->spin>0?TAU*2*c->spin/c->spinT:0);int view=yaw_view(base),pose=c->drift?2:((int)(c->px/9)&1);if(absf(c->v)<3)pose=0;
    float cmp=c->settle?fm_sinf((.29f-c->settle)*26)*c->settle*.5f:0,kx=k*.25f*(1+cmp),ky=k*.25f*(1-cmp);int z=zval(cz[i],5),ghost=c->hide>0,hz=hazef(cz[i]);
    if(ghost){rdpq_mode_combiner(RDPQ_COMBINER1((ENV,TEX0,PRIM_ALPHA,TEX0),(TEX0,0,ENV,0)));rdpq_mode_blender(RDPQ_BLENDER_MULTIPLY);rdpq_mode_zbuf(true,false);rdpq_set_env_color(RGBA32(170,190,255,c->hide<1.2f&&((int)(gt*10)&1)?235:150));hz=60;}
    else if(c->can>0){static const uint32_t rb[6]={0xff5a3c,0xffb01e,0xfff06a,0x6af08a,0x5ac8ff,0xe07aff};if(c->can>1.4f||((int)(gt*9)&1)){color_t rc=RGB(rb[(int)(gt*13)%6]);rdpq_set_env_color(rc);hz=72;}}
    kart_sprite(i,c->set,pose*48+view,sx_[i],sy_[i],kx,ky,z,hz);if((c->hold&&c->item==BI_MASK)||c->hide>0)kart_mask(c->set,pose*48+view,sx_[i],sy_[i],kx,ky,z,hz);
    if(ghost)bb_mode(fogc);else rdpq_set_env_color(fogc);}
  // --- balloons circle their driver, one frame of artwork per player colour
  n=0;for(int i=0;i<nbk;i++){BK*c=&bk[i];if(cz[i]<0||(c->hide>0&&c!=me))continue;for(int j=0;j<c->balloons;j++){float a=gt*2.1f+j*TAU/3+i,r=10.5f;n=add(n,c->x+fm_cosf(a)*r,c->z+9.5f+1.1f*fm_sinf(gt*3.1f+j*2+i),c->y+fm_sinf(a)*r,.92f,3,i,0);}}bb_draw(bbLoon,il,n);
  for(int i=0;i<nbk;i++){BK*c=&bk[i];if(cz[i]<20||c->spin<=0)continue;n=0;for(int j=0;j<3;j++){float a=j*TAU/3+gt*8;n=add(n,c->x-cdy*fm_cosf(a)*8,c->z+18+fm_sinf(a)*2,c->y+cdx*fm_cosf(a)*8,6,5,0,0);}bb_draw(icons[24],il,n);}
  PR(5);glow_mode(spGlow);
  for(int i=0;i<nbk;i++){BK*c=&bk[i];if(cz[i]<20)continue;float k=FY/cz[i],x=sx_[i],y=sy_[i];int z=zval(cz[i],6);float ya=c->heading+c->slide*.38f-atan2f(cdy,cdx),sn,cs;fm_sincosf(ya,&sn,&cs);
    if(c->boost>0&&c->spin<=0&&cs>.3f){float fl=1+.22f*fm_sinf(gt*43+i);for(int s=-1;s<=1;s+=2){float u=(s*8*cs-22*sn)*.25f*k,w=(-14+.36f*22*cs)*.25f*k;blob(x+u,y+w+1.0f*k,2.1f*k*fl,3.2f*k*fl,z,RGBA32(60,225,255,220));blob(x+u,y+w+.5f*k,1.0f*k,1.8f*k*fl,z,RGBA32(255,255,255,255));}}
    int sf=arena_surf(c->x,c->y),dust=!c->air&&absf(c->v)>40&&(sf==1||sf==2||(sf==4&&c->slide)||(sf==3&&c->skid));if(!c->air&&(c->drift>0||dust)){uint32_t col=dust?(sf==1?0xE8D2A0:sf==2?0xE4FBFF:0xFFFFFF):c->drift>.78f?0xFFC03A:0x66E9FF;for(int s=-1;s<=1;s+=2)for(int j=0;j<4;j++){float age=fmodp(gt*4+j*.25f+(s>0?.12f:0),1),u=s*(4+age*3)*cs-4.2f*sn-c->wheel*age*8,w=.36f*(s*4*sn+4.2f*cs)-1.5f+age*2.7f-fm_sinf(age*PI_)*(sf==2?5.5f:2.2f);blob(x+u*k,y+w*k,(.7f+age)*k*(dust?1.6f:1),(.7f+age)*k*(dust?1.4f:1),z,RGA(col,(int)(230*(1-age))));}}
    if(c->can>0){for(int j=0;j<7;j++){float a=fmodp(gt*1.7f+j*.143f,1),b=j*2.4f+gt;blob(x+fm_cosf(b)*9*k,y-(2+a*19)*k,(1.5f-a*.8f)*k,(1.5f-a*.8f)*k,z,RGBA32(255,225,130,(int)(230*(1-a))));}}
    if(c->hold&&(c->item==BI_SOAP)&&c!=me)blob(x,y-16*k,2.2f*k,2.2f*k,z,RGBA32(255,170,205,120));}
  if(A.id==0)for(int i=0;i<18;i++){float a=(i%6)*TAU/6,t=fmodp(gt*.9f+(i/6)*.33f+(i%6)*.05f,1),h=22*4*t*(1-t),X=520+fm_cosf(a)*(31-t*6),Y=512+fm_sinf(a)*(31-t*6),sx,sy,z=proj(X,h+1,Y,&sx,&sy);if(z<18||z>520)continue;float k=FY/z;blob(sx,sy,1.5f*k,2.2f*k,zval(z,2),RGBA32(225,250,255,200));}
  if(A.indoor)for(int i=0;i<8;i++){float X=128+(i&3)*256,Y=i>>2?700:324,sx,sy,z=proj(X,190,Y,&sx,&sy);if(z<40||z>FAR_)continue;float k=FY/z;blob(sx,sy,26*k,13*k,zval(z,0),RGBA32(200,225,255,150));blob(sx,sy,11*k,5*k,zval(z,0),RGBA32(255,255,255,255));}
  for(int i=0;i<NBPUFF;i++)if(bpuff[i].on){BPuff*f=&bpuff[i];float sx,sy,z=proj(f->x,f->z,f->y,&sx,&sy);if(z<16||z>700)continue;float k=FY/z,u=f->age/f->life,r=f->size*(1-u)*k;blob(sx,sy,r,r,zval(z,4),RGA(f->col,235));}
  for(int i=0;i<NBSHOT;i++)if(bshot[i].on&&bshot[i].type!=BI_SOAP){BShot*s=&bshot[i];float sx,sy,z=proj(s->x,s->z+6,s->y,&sx,&sy);if(z<18||z>500)continue;float k=FY/z;blob(sx,sy,9.5f*k,9.5f*k,zval(z,-3),RGA(s->type==BI_BALL?0xff8a2a:0xffe14a,80));}
  t3d_frame_start();t3d_viewport_attach(v);t3d_matrix_push(mId);bsheer(ratio,sec);t3d_matrix_pop(1);rdpq_set_scissor(vx,vy,vx+vw,vy+vh);
  if(me->boost>0||me->can>0){ui_mode();for(int j=0;j<16;j++){float a=j*2.4f,r=fmodp(j*37+battleClock*460,90)+vh*.36f;float x=CX+fm_cosf(a)*r,y=vy+vh*.44f+fm_sinf(a)*r*.7f;rectc(x,y,2,2,RGBA32(255,255,239,120));rectc(x+fm_cosf(a)*6,y+fm_sinf(a)*4,2,2,RGBA32(255,255,239,80));}}
  PR(6);clipL=clipT=0;clipR=320;clipB=240;
}
