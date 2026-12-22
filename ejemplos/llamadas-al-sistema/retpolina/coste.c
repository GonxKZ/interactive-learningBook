#include <stdio.h>
#include <time.h>

[[gnu::noinline]] static long sumar(long x) { return x + 1; }

int main(void) {
    long (*volatile guardada)(long) = sumar; // volatile: que la lea cada vez
    double menor = 1e9;
    for (int tanda = 0; tanda < 50; tanda++) {
        struct timespec a, b;
        long x = 0;
        clock_gettime(CLOCK_MONOTONIC, &a);
        for (int i = 0; i < 100000; i++) x = guardada(x);
        clock_gettime(CLOCK_MONOTONIC, &b);
        double una = ((b.tv_sec - a.tv_sec) * 1e9 + (b.tv_nsec - a.tv_nsec)) / x;
        if (una < menor) menor = una;
    }
    printf("%.1f ns por llamada\n", menor);
}
