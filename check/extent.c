/* extent.c - an order for ringing twelve bells that uses every row once.
 *
 * Built by nesting plain hunts. E(n) is a circular list of all n! rows on n bells in
 * which every other change is X (all neighbours swap). To get E(n) from E(n-1), take
 * the rows of E(n-1) two at a time and let a new, lighter bell hunt out to the back
 * and home again through each pair: 2n rows per pair, n!/2n pairs... = n! rows.
 *
 * row_at(i)  : the i-th row, straight from i (this is what the page does with the clock)
 * index_of(r): the inverse
 * main       : checks the lot, by brute force.
 *
 * gcc -O3 -march=native -pthread extent.c -o extent && ./extent
 */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <pthread.h>
#include <time.h>

typedef uint64_t u64;
static uint8_t H[13][24][12];      /* H[n][j][p]: where the bell in place p is after j changes of plain hunt on n */

static void tables(void){
  for(int n=2;n<=12;n++) for(int j=0;j<2*n;j++) for(int p=0;p<n;p++){
    int q = (p&1) ? 2*n-1-p : p;          /* odd places start by coming down, even ones by going up */
    q = (q+j)%(2*n);
    H[n][j][p] = q<n ? q : 2*n-1-q;
  }
}

/* N bells, numbered 1..N. i in [0, N!) */
static inline void row_at(int N, u64 i, uint8_t *r){
  int j[13]; 
  u64 v=i;
  for(int n=N;n>=3;n--){ j[n]=v%(2*n); v=2*(v/(2*n)); }
  j[2]=v&1;
  uint8_t a[12], b[12];
  /* two tenors */
  if(j[2]){a[0]=N;a[1]=N-1;} else {a[0]=N-1;a[1]=N;}
  for(int n=3;n<=N;n++){
    const uint8_t *h=H[n][j[n]];
    b[h[0]]=N+1-n;
    for(int p=1;p<n;p++) b[h[p]]=a[p-1];
    memcpy(a,b,12);
  }
  memcpy(r,a,N);
}

static u64 index_of(int N, const uint8_t *r){
  /* peel off the lightest bell each time */
  uint8_t a[13][12]; int p[13];
  memcpy(a[N],r,N);
  for(int n=N;n>=3;n--){
    int bell=N+1-n, at=0; while(a[n][at]!=bell) at++;
    p[n]=at;
    const uint8_t *h=H[n][at];
    for(int q=1;q<n;q++) a[n-1][q-1]=a[n][h[q]];
  }
  u64 m = a[2][0]==N ? 1 : 0;
  for(int n=3;n<=N;n++) m = (m>>1)*(2*n) + ((m&1) ? 2*n-1-p[n] : p[n]);
  return m;
}

static u64 F[13];
static inline u64 lehmer(int N,const uint8_t *r){
  u64 k=0; unsigned free=(1u<<N)-1;
  for(int p=0;p<N;p++){ unsigned bit=1u<<(r[p]-1); k+=__builtin_popcount(free&(bit-1))*F[N-1-p]; free&=~bit; }
  return k;
}

static int NB; static u64 *seen;
typedef struct { u64 lo,hi; u64 dup,badmove,badcross,threes,badinv; u64 swaps[7]; } Job;

static void *work(void *vp){
  Job *J=vp; int N=NB; uint8_t r[12],s[12],t[12];
  u64 T=F[N];
  /* two rows of run-up so the "same place three times" test covers the seams */
  row_at(N,(J->lo+T-2)%T,s); row_at(N,(J->lo+T-1)%T,t);
  for(u64 i=J->lo;i<J->hi;i++){
    row_at(N,i,r);
    u64 k=lehmer(N,r), m=1ull<<(k&63);
    u64 old=__atomic_fetch_or(&seen[k>>6],m,__ATOMIC_RELAXED);
    if(old&m) J->dup++;
    /* change from t to r: only neighbours may swap */
    int sw=0,bad=0;
    for(int p=0;p<N;){
      if(r[p]==t[p]) p++;
      else if(p+1<N && r[p]==t[p+1] && r[p+1]==t[p]) { sw++; p+=2; }
      else { bad=1; break; }
    }
    J->badmove+=bad; J->swaps[sw]++;
    if((i&1) && sw!=N/2) J->badcross++;      /* every other change is X */
    for(int p=0;p<N;p++) if(r[p]==t[p] && t[p]==s[p]) { J->threes++; break; }
    if((i%997)==0 && index_of(N,r)!=i) J->badinv++;
    memcpy(s,t,12); memcpy(t,r,12);
  }
  return 0;
}

int main(void){
  tables(); F[0]=1; for(int i=1;i<13;i++) F[i]=F[i-1]*i;
  for(NB=3;NB<=12;NB++){
    int N=NB; u64 T=F[N];
    seen=calloc(T/64+1,8);
    struct timespec a,b; clock_gettime(CLOCK_MONOTONIC,&a);
    enum{TH=2}; pthread_t th[TH]; Job J[TH]; memset(J,0,sizeof J);
    for(int k=0;k<TH;k++){ J[k].lo=T*k/TH; J[k].hi=T*(k+1)/TH; pthread_create(&th[k],0,work,&J[k]); }
    Job S; memset(&S,0,sizeof S);
    for(int k=0;k<TH;k++){ pthread_join(th[k],0); S.dup+=J[k].dup; S.badmove+=J[k].badmove; S.badcross+=J[k].badcross; S.threes+=J[k].threes; S.badinv+=J[k].badinv; for(int q=0;q<7;q++) S.swaps[q]+=J[k].swaps[q]; }
    clock_gettime(CLOCK_MONOTONIC,&b);
    u64 count=0; for(u64 k=0;k<=T/64;k++) count+=__builtin_popcountll(seen[k]);
    uint8_t r[12]; row_at(N,0,r);
    int rounds=1; for(int p=0;p<N;p++) if(r[p]!=p+1) rounds=0;
    printf("%2d bells: %9llu rows, %9llu different, repeats %llu, illegal moves %llu, alternate change not cross %llu, a bell 3 blows in one place %llu, starts in rounds %s, inverse wrong %llu, %.1fs\n",
      N,(unsigned long long)T,(unsigned long long)count,(unsigned long long)S.dup,(unsigned long long)S.badmove,(unsigned long long)S.badcross,(unsigned long long)S.threes,rounds?"yes":"NO",(unsigned long long)S.badinv,
      (b.tv_sec-a.tv_sec)+(b.tv_nsec-a.tv_nsec)/1e9);
    printf("          pairs swapped per change:"); for(int q=1;q<=N/2;q++) printf("  %d:%llu",q,(unsigned long long)S.swaps[q]); printf("\n");
    fflush(stdout); free(seen);
  }
  return 0;
}
