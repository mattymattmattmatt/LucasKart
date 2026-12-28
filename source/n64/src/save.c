#include "lk.h"
Save sv; static int ok;
static const eepfs_entry_t ent[]={{"save.dat",sizeof(Save),true,true}};
static void fresh(void){memset(&sv,0,sizeof sv);sv.magic=0x4C4B3634;sv.music=2;sv.fx=3;sv.pace=1;sv.radar=1;sv.stick=1;sv.rumble=1;for(int i=0;i<3;i++)sv.books[i].finish=255;}
static void load_(void);
void save_init(void){load_();if((sv.books[0].finish&sv.books[1].finish&sv.books[2].finish)==255)for(int i=0;i<3;i++)sv.books[i].finish=0;}
static void load_(void){
  _Static_assert(sizeof(Save)<=246,"save too big for a 4 kbit EEPROM with a backup copy");
  fresh();if(eeprom_present()==EEPROM_NONE)return;if(eepfs_init(ent,1)!=EEPFS_ESUCCESS)return;ok=1;
  if(!eepfs_verify_signature()){eepfs_wipe();eepfs_write("save.dat",&sv,sizeof sv);return;}
  Save t;if(eepfs_read("save.dat",&t,sizeof t)==EEPFS_ESUCCESS&&t.magic==sv.magic){sv=t;sv.music&=3;sv.fx&=3;if(sv.pace>2)sv.pace=1;if(sv.stick>2)sv.stick=1;for(int i=0;i<3;i++){if(sv.books[i].cleared>15)sv.books[i].cleared=0;for(int k=0;k<15;k++)sv.books[i].stars[k]&=7;}for(int i=0;i<18;i++)sv.paint[i]&=7;}
}
// Trophies and the secret circuit's best time live in three spare bytes, so older saves carry straight over
static uint32_t xget(void){return sv.books[0].finish|sv.books[1].finish<<8|sv.books[2].finish<<16;}
static void xset(uint32_t v){for(int i=0;i<3;i++)sv.books[i].finish=v>>(8*i);}
int trophy_get(int c){return xget()>>(2*c)&3;}
void trophy_set(int c,int m){xset((xget()&~(3u<<(2*c)))|(uint32_t)m<<(2*c));}
float best_get(int c){return (c<16?sv.best[c]:(int)(xget()>>10))*.01f;}
int best_set(int c,float t){int cs=(int)(t*100),o=(int)(best_get(c)*100+.5f);if((o&&cs>=o)||cs>(c<16?65534:16382))return 0;if(c<16)sv.best[c]=cs;else xset((xget()&1023)|(uint32_t)cs<<10);return 1;}
int aurora_open(void){if(ck(CK_ALL))return 1;for(int i=0;i<NCUP;i++)if(trophy_get(i)<3)return 0;return 1;}
int course_ok(int c){return c<15||(c==15&&(full_cup()||ck(CK_ALL)))||(c==16&&aurora_open());}
void save_write(void){if(ok)eepfs_write("save.dat",&sv,sizeof sv);}
void save_reset_story(void){uint32_t x=xget();memset(sv.books,0,sizeof sv.books);xset(x);sv.celebrated=0;memset(sv.paint,0,sizeof sv.paint);save_write();}
int star_count(int b){int n=0;for(int i=0;i<15;i++){int m=sv.books[b].stars[i];n+=(m&1)+(m>>1&1)+(m>>2&1);}return n;}
int unlocked(void){return ck(CK_ALL)?2:sv.books[0].cleared<15?0:sv.books[1].cleared<15?1:2;}
int full_cup(void){for(int b=0;b<3;b++)if(sv.books[b].cleared<15||star_count(b)<45)return 0;return 1;}
int roster_size(void){return full_cup()||ck(CK_ALL)?18:unlocked()==2?17:16;}
int circuit_count(void){return full_cup()||ck(CK_ALL)?16:15;}
