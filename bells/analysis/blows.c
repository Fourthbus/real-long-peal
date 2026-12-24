#include <math.h>
// y += sum a*h[u][.] placed at n ; h: Q rows of L ; run over a slice of the output so threads never meet
void put(float*y,long lo,long hi,const float*h,long L,const long*n,const int*u,const float*a,long m){for(long j=0;j<m;j++){long s=n[j],b=s<lo?lo-s:0,e=s+L>hi?hi-s:L;const float*g=h+u[j]*L;float k=a[j];for(long i=b;i<e;i++)y[s+i]+=k*g[i];}}
void take(const float*r,long N,float*g,long L,const long*n,const int*u,const float*a,long m){for(long j=0;j<m;j++){long s=n[j],b=s<0?-s:0,e=s+L>N?N-s:L;float*q=g+u[j]*L;float k=a[j];for(long i=b;i<e;i++)q[i]+=k*r[s+i];}}
