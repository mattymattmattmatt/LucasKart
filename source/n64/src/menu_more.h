// Part of menu.c: the studio splash, Grand Prix cups, the podium and the title screen's demo.
const char*const CUP[NCUP][2]={{"COAST CUP","Surf, sand and penguins"},{"COUNTRY CUP","Orchards, berries and the river"},{"CITY CUP","Runways, roses and laneways"},{"SEASIDE CUP","Trams, cranes and dodgems"},{"GRAND FINAL","Under lights, all the way to the Oval"}};
const uint8_t CUPC[NCUP][3]={{0,5,3},{1,4,12},{2,8,10},{7,6,11},{13,9,14}};
static const uint32_t METAL[4]={0x40609a,0xd98a4e,0xc9d6ea,0xffc94d};
static BB*trop[3];
static void trophy(int metal,float x,float y,float h,float t){ // metal 1 to 3. y = bottom
  if(!trop[metal-1])trop[metal-1]=bb_load("trophy%d",metal);BB*b=trop[metal-1];bb_mode(RGB(0));rdpq_mode_zbuf(false,false);Inst i={imod((int)(t*9),b->frames),0,x+uiX,y+uiY,h,0,0};bb_draw(b,&i,1);
}
static void trophies_free(void){rspq_wait();for(int i=0;i<3;i++)if(trop[i]){free(trop[i]);trop[i]=NULL;}}
// ---------- Grand Prix
int gpCup,gpRace,gpPts[NCARS],gpId[NCARS],gpAdd[NCARS];float gpTop[NCARS];static int gpRank[NCARS],gpTie[NCARS],gpDone;
int gp_on(void){return mode==M_GP;}
void gp_label(char*o){sprintf(o,"%s  /  Race %d of 3",CUP[gpCup][0],gpRace+1);}
static void gp_start(int cup){gpCup=cup;gpRace=0;gpDone=0;memset(gpPts,0,sizeof gpPts);memset(gpAdd,0,sizeof gpAdd);
  int pool[18],np=0,H=humans();for(int i=0;i<roster_size();i++){int t=0;for(int p=0;p<H;p++)t|=i==picks[p];if(!t)pool[np++]=i;}
  for(int i=0;i<NCARS;i++){if(i<H)gpId[i]=picks[i];else{int k=irand(np);gpId[i]=pool[k];pool[k]=pool[--np];}gpTop[i]=i==NCARS-1?15.5f:i==NCARS-2?13:frand(12);} // two of them are the ones to beat all cup long
  course=CUPC[cup][0];start_race();}
static void gp_score(void){static const uint8_t pt[8]={10,8,6,5,4,3,2,1};int used=0;for(int i=0;i<NCARS;i++){int r=race_rank(&cars[i])-1;while(r<7&&used>>r&1)r++;used|=1<<r;gpRank[i]=r;gpAdd[i]=pt[r];gpPts[i]+=pt[r];}
  used=0;for(int k=0;k<NCARS;k++){int b=-1;for(int i=0;i<NCARS;i++)if(!(used>>i&1)&&(b<0||gpPts[i]>gpPts[b]||(gpPts[i]==gpPts[b]&&gpRank[i]<gpRank[b])))b=i;used|=1<<b;gpTie[b]=k;}} // gpTie: place in the cup so far
static int gp_best_human(void){int b=0;for(int p=1;p<humans();p++)if(gpTie[p]<gpTie[b])b=p;return b;}
static void stand_(void){ // the race result, points ticking across, then the table shuffles into cup order
  dim(150);uiY=(int)(-230*(1-easeback(st/.45f)));panel(30,12,260,178,RGBA32(14,28,66,244),RGB(0xffc94d));txt(F_M,C_WHITE,0,40,29,"%s",CUP[gpCup][0]);txt(F_S,C_CYAN,2,280,28,"RACE %d OF 3",gpRace+1);
  float a=clampf((st-1.5f)/.9f,0,1),b=ease((st-2.7f)/.7f);static int lt=-1;int tk=(int)(a*10);if(st<.1f)lt=0;if(tk!=lt){lt=tk;snd(168,.35f,.9f+tk*.03f);}
  for(int i=0;i<NCARS;i++){float y=36+(gpRank[i]+(gpTie[i]-gpRank[i])*b)*19;Car*c=&cars[i];int me=c->player,pl=b>.5f?gpTie[i]:gpRank[i];ui_mode();if(me)rectc(36,y,248,18,RGA(PCOL[me-1],b>=1?120:90));else rectc(36,y,248,18,RGBA32(30,54,100,150));rectc(58,y+1,22,16,RGA(PAINT[c->id],210));
    face(c->set,0,69,y+17,19);txt(F_M,pl?C_WHITE:C_GOLD,2,55,(int)y+15,"%d",pl+1);txt(F_T,me?C_WHITE:C_GREY,0,88,(int)y+14,"%s",NAMES[c->id]);if(me&&split)txt(F_S,PTXT[me-1],0,150,(int)y+13,"P%d",me);
    int left=gpAdd[i]-(int)(gpAdd[i]*a+.01f);if(b<=0)txt(F_T,C_GREEN,2,236,(int)y+14,"+%d",left>0?left:gpAdd[i]);txt(F_M,C_GOLD,2,276,(int)y+15,"%d",gpPts[i]-left);}
  static const char*l1[2]={"NEXT RACE","QUIT CUP"},*l2[1]={"THE PODIUM"};int last=gpRace==2;rows_btn(last?l2:l1,last?1:2,198);uiY=0;
  if(st>.7f&&(nv[0].a||nv[0].s)){if(st<3.4f){st=3.4f;return;}OKS;if(!last&&cur)go(S_HOME);else if(last)go(S_PODIUM);else{gpRace++;course=CUPC[gpCup][gpRace];start_race();}}
}
static void firework(int k,float t){float p=1.7f,u=fmodp(t*.9f+k*.61f,p);int n=(int)((t*.9f+k*.61f)/p);float x=40+fmodp(n*97.f+k*131,240),y=34+fmodp(n*53.f+k*29,56);static const uint32_t c[5]={0xffc94d,0x7cebff,0xff6a5e,0xe06bff,0x74f5a6};uint32_t q=c[(n+k)%5];
  if(u<.35f){glow2d(x,190-(190-y)*easeout(u/.35f),4,7,RGBA32(255,240,200,230));return;}u=(u-.35f)/1.1f;if(u>1)return;ui_mode();for(int j=0;j<18;j++){float a=j*TAU/18+n,r=(j&1?38:27)*easeout(u);rectc(x+fm_cosf(a)*r,y+fm_sinf(a)*r+16*u*u,2,2,RGA(q,(int)(255*(1-u))));}if(u<.25f)glow2d(x,y,46,40,RGA(q,(int)(190*(1-u*4))));}
static void podium_(void){
  int o[3];for(int i=0;i<NCARS;i++)if(gpTie[i]<3)o[gpTie[i]]=i;int hb=gp_best_human(),pl=gpTie[hb],metal=pl<3?3-pl:0;pic("hill",0,0,1,1);ui_mode();rectc(0,0,320,240,RGBA32(8,12,40,90));
  if(!gpDone){gpDone=1;if(metal>trophy_get(gpCup)&&!cheated){trophy_set(gpCup,metal);gpDone=2;save_write();}snd(171,.6f,1);}
  float t=st;static float lt;if(lt>t)lt=0;if(lt<3.1f&&t>=3.1f){snd(metal?96:95,.65f,1);if(metal)snd(169,.55f,1);}if(lt<1.1f&&t>=1.1f)snd(168,.5f,.7f);if(lt<2.1f&&t>=2.1f)snd(168,.5f,.9f);lt=t;
  if(t>3.1f)for(int k=0;k<3;k++)firework(k,t);
  static const float px[3]={160,72,248},ph[3]={62,40,28},rt[3]={3.1f,2.1f,1.1f};static const uint32_t pc_[3]={0xffc94d,0xc9d6ea,0xd98a4e};
  for(int k=2;k>=0;k--){float x=px[k],top=206-ph[k];ui_mode();rectc(x-41,top,82,ph[k]+4,RGB(0x16244e));rectc(x-41,top,82,5,RGB(pc_[k]));rectc(x-41,top+5,82,2,RGBA32(0,0,0,90));rectc(x-41,top,3,ph[k]+4,RGBA32(255,255,255,40));txt(F_L,k?C_WHITE:C_GOLD,1,(int)x,(int)top+30,"%d",k+1);
    float u=(t-rt[k]);if(u<0)continue;int i=o[k],id=gpId[i];float drop=u<.5f?(1-easeback(u/.5f))*-120:0,hop=u>.6f?absf(fm_sinf(t*(k?3.1f:4.2f)+k))*(k?3:7):0;if(!k)glow2d(x,top-22,60,40,RGBA32(255,200,80,(int)(120+40*fm_sinf(t*4))));
    menu_kart(8+k,id,i<humans()?sv.paint[id]:0,x,top+3+drop-hop,k?1.12f:1.42f,PI_+(k==1?.5f:k==2?-.5f:0)+(k?0:.35f*fm_sinf(t*1.4f)));txt(F_S,i<humans()?C_CYAN:C_WHITE,1,(int)x,(int)top+(k==2?25:42)+(k==2?0:0),"%s",k==2?"":NAMES[id]);if(k==2)txt(F_S,i<humans()?C_CYAN:C_WHITE,1,(int)x,218,"%s",NAMES[id]);}
  if(t>3.1f){float in=easeback((t-3.1f)/.5f);uiY=(int)(-70*(1-in));char b[40];if(metal)sprintf(b,"%s TROPHY!",METN[metal]);else sprintf(b,"%s PLACE",(const char*[]){"4TH","5TH","6TH","7TH","8TH"}[pl-3]);ui_mode();rectc(44,14,232,42,RGBA32(12,22,56,215));rectc(44,12,232,2,RGB(METAL[metal]));rectc(44,56,232,2,RGB(METAL[metal]));txt(F_L,metal==3?C_GOLD:C_WHITE,1,160,37,"%s",b);
    txt(F_S,C_CYAN,1,160,50,"%s   %d points%s",CUP[gpCup][0],gpPts[hb],gpDone==2?"   NEW!":"");uiY=0;if(metal){trophy(metal,30,62+3*fm_sinf(t*2),46,t);trophy(metal,290,62-3*fm_sinf(t*2),46,-t);}if(metal)confetti(fmodp(t-3.1f,5));}
  if(t>3.4f){hint(aurora_open()&&gpDone==2&&metal==3?"A  Something is glowing in the sky...":"A Continue");if(nv[0].a||nv[0].s){OKS;trophies_free();go(S_CUPS);}}
}
static void cups(void){
  char s[40];if(split)sprintf(s,"%d PLAYERS",split);else sprintf(s,"3 RACES, 8 KARTS  /  %s",NAMES[pick]);header("GRAND PRIX",s);int n=NCUP+1;
  for(int i=0;i<n;i++){float x=12+i%3*100,y=48+i/3*66;int on=cur==i,sec=i==NCUP,op=!sec||aurora_open(),tr=sec?0:trophy_get(i);panel(x-2,y-2,98,64,RGBA32(14,28,66,245),on?RGB(0xffc94d):RGB(0x547097));if(on)panel(x-3,y-3,100,66,RGBA32(0,0,0,0),RGB(0xffc94d));
    if(op){scis(x,y,x+94,y+60);char p[4];sprintf(p,"%d",sec?16:CUPC[i][i==4?2:0]);pic(p,x-1,y-6,.6f,.6f);scis(0,0,320,240);}ui_mode();rectc(x,y+45,94,15,RGBA32(10,18,46,225));if(!on)rectc(x,y,94,45,RGBA32(8,14,38,op?95:200));
    txt(F_S,on?C_GOLD:C_WHITE,1,(int)x+47,(int)y+56,"%s",sec?(op?"SOUTHERN LIGHTS":"? ? ?"):CUP[i][0]);if(!op)txt(F_L,C_GREY,1,(int)x+47,(int)y+34,"?");
    if(tr)trophy(tr,x+80,y+42,34,on?gt:0);}
  panel(10,180,300,41,RGBA32(12,24,58,240),RGB(0x547097));
  if(cur<NCUP)for(int k=0;k<3;k++){int c=CUPC[cur][k];float x=16+k*98;ui_mode();route_draw(c,x+15,200,30,0,RGB(0x060c22),4);route_draw(c,x+15,200,30,0,RGB(COURSE_COL[c]),1.8f);txt(F_S,C_WHITE,0,(int)x+31,198,"%s",COURSE[c][1]);txt(F_S,C_GREY,0,(int)x+31,210,"%d",k+1);}
  else txt(F_T,aurora_open()?C_CYAN:C_GREY,1,160,204,aurora_open()?"A secret circuit in the night sky. Race it!":"Win gold in all five cups...");
  hint("A Start      B Back");Nav*q=&nv[0];int o=cur;if(q->l)cur=cur%3?cur-1:cur+2;if(q->r)cur=cur%3<2?cur+1:cur-2;if(q->u||q->d)cur=imod(cur+3,6);if(o!=cur)TICK;
  if(q->a||q->s){if(cur==NCUP){if(!aurora_open())snd(110,.4f,.6f);else{OKS;trophies_free();mode=M_QUICK;course=16;start_race();}}else{OKS;trophies_free();gp_start(cur);}}if(q->b){trophies_free();go(split?S_MODE:S_DRIVERS);}
}
// ---------- the title screen's demo: a race filmed from everywhere, until somebody presses a button
static float demoT;static int demoKeep[2];
static void demo_start(void){demoKeep[0]=picks[0];demoKeep[1]=course;attract=1;demoT=0;split=0;story=0;mode=M_QUICK;pick=irand(16);static int dc=-1;int c;do c=irand(15);while(c==dc);dc=course=c;start_race();}
void demo_step(float dt){
  demoT+=dt;int k=0;for(int p=0;p<4;p++)if(joypad_is_connected(p)){joypad_buttons_t b=joypad_get_buttons_pressed(p);k|=b.a|b.b|b.start|b.z|b.r|b.l;}
  if(wipe<=0&&(k||demoT>44||raceOver||finT>1)){go(S_HOME);}
}
void demo_card(void){extern void cut_draw(void);rdpq_set_scissor(0,0,320,240);cut_draw();letterbox(1);spr(spLogoS,62,34,1,1);uiX=(int)(200*(1-easeout((demoT-.6f)/.6f)));ui_mode();rectc(196,30,124,15,RGBA32(10,18,46,190));txt(F_S,C_CYAN,2,310,41,"%s",COURSE[course][0]);uiX=0;if(fmodp(gt,1.1f)<.75f)txt(F_M,C_GOLD,1,160,234,"PRESS START");}
// ---------- power-on
static void boot(void){
  ui_mode();rdpq_mode_blender(0);rectc(0,0,320,240,RGB(0x04060f));float t=st;static int hit;if(t<.1f)hit=0;if(!hit&&t>.35f){hit=1;snd(167,.75f,1);}
  float in=ease((t-.35f)/.5f),out=ease((t-3.0f)/.45f),k=in*(1-out);if(k>0){glow2d(160,112,190,70,RGBA32(40,90,220,(int)(120*k)));glow2d(160,112,110,26,RGBA32(120,220,255,(int)(110*k*(.8f+.2f*fm_sinf(t*9)))));
    for(int j=0;j<26;j++){float a=j*2.4f,r=20+fmodp(j*37+t*46,130);ui_mode();rectc(160+fm_cosf(a)*r*1.25f,112+fm_sinf(a)*r*.6f,2,2,RGBA32(150,225,255,(int)(150*k*(1-r/150))));}
    int j=t<.62f&&t>.35f?irand(9)-4:0;if(t>.35f&&out<.6f){if(j)txt(F_L,C_RED,1,160+j,118,"MATTY P");txt(F_L,C_WHITE,1,160-j,118,"MATTY P");if(t>.8f)txt(F_M,C_CYAN,1,160,136,"FROM I.T.");if(t>1.5f)txt(F_S,C_GREY,1,160,164,"presents a family production");}
    ui_mode();float w=140*easeout((t-.6f)/.6f);rectc(160-w/2,91,w,1,RGBA32(124,235,255,(int)(220*k)));rectc(160-w/2,144,w,1,RGBA32(124,235,255,(int)(220*k)));}
  if(st>3.5f||(st>.3f&&(nv[0].a||nv[0].s)))go(S_HOME);
}

// ---------- everything the family has won, on one shelf
static void room(void){
  int gold=0,any=0,tm=0,st_=0,pts=0;for(int i=0;i<NCUP;i++){int t=trophy_get(i);gold+=t==3;any+=t>0;pts+=t;}for(int c=0;c<15;c++)tm+=best_get(c)>0;for(int b=0;b<3;b++)st_+=star_count(b);int un=unlocked(),ch=0;for(int i=0;i<CK_N;i++)ch+=cheat_found(i);
  int cl=sv.books[0].cleared+(un>0?sv.books[1].cleared:0)+(un>1?sv.books[2].cleared:0);int pc=(int)(30.f*cl/45+25.f*st_/135+25.f*pts/15+10.f*tm/15+10.f*ch/CK_N+.01f);char h[32];sprintf(h,"%d%% COMPLETE",pc);header("TROPHY ROOM",h);
  ui_mode();rectc(12,50,296,82,RGBA32(12,24,58,235));rectc(12,120,296,5,RGB(0x8a5a34));rectc(12,125,296,3,RGB(0x4a2c1c));
  for(int i=0;i<NCUP;i++){int t=trophy_get(i),x=42+i*59;if(t){glow2d(x,92,30,34,RGA(METAL[t],110));trophy(t,x,121,56,gt+i*.4f);}else{ui_mode();rectc(x-13,70,26,30,RGBA32(40,56,98,255));rectc(x-4,100,8,12,RGBA32(40,56,98,255));rectc(x-11,112,22,8,RGBA32(40,56,98,255));txt(F_M,C_GREY,1,x,91,"?");}static const char*const sh[NCUP]={"COAST","COUNTRY","CITY","SEASIDE","GRAND FINAL"};txt(F_S,t?C_WHITE:C_GREY,1,x,142,"%s",sh[i]);}
  const char*l[5]={"Story stages","Gold stars","Gold trophies","Circuit records","Cheats found"};int v[5]={cl,st_,gold,tm,ch},mx[5]={un>1?45:un?30:15,un>1?135:un?90:45,5,15,CK_N};
  for(int i=0;i<5;i++){float y=150+i*13.6f;ui_mode();rectc(12,y,296,12,i&1?RGBA32(12,24,58,215):RGBA32(24,48,90,225));rectc(150,y+4,110,4,RGBA32(8,14,38,255));rectc(150,y+4,110*minf(1,v[i]/(float)mx[i])*easeout((st-.2f-i*.08f)/.6f),4,v[i]>=mx[i]?RGB(0xffc94d):RGB(0x7cebff));txt(F_S,C_CYAN,0,20,(int)y+10,"%s",l[i]);txt(F_S,v[i]>=mx[i]?C_GOLD:C_WHITE,2,302,(int)y+10,"%d/%d",v[i],mx[i]);}
  hint("B Back");if(nv[0].b||nv[0].a||nv[0].s){OKS;trophies_free();go(S_HOME);}
}
#ifdef DEV_PODIUM
void podium_dev(void){static const int w[8]={6,1,2,3,4,5,7,8};for(int i=0;i<8;i++){gpId[i]=w[i];gpTie[i]=i;gpPts[i]=28-i*4;}mode=M_GP;enter(S_PODIUM);}
#endif
