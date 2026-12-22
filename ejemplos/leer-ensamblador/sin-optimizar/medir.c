#include <stdio.h>
#include <time.h>

enum { N = 1000 };
long suma(const long *v, long n);

int main(void) {
    static long v[N];
    double mejor = 1e12;
    for (int i = 0; i < 20000; i++) {
        struct timespec a, b;
        clock_gettime(CLOCK_MONOTONIC, &a);
        suma(v, N);
        clock_gettime(CLOCK_MONOTONIC, &b);
        double tarda = (double)(b.tv_sec - a.tv_sec) * 1e9 + (double)(b.tv_nsec - a.tv_nsec);
        if (tarda < mejor) mejor = tarda;
    }
    printf("%.2f ns por número\n", mejor / N);
}
