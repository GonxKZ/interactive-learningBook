#include <stdio.h>
#include <time.h>

const long veces = 100000;

double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

double sumas(void) {
    long x = 0, y = 1;
    double inicio = ahora();
    for (long i = 0; i < veces; i++)
        __asm__("add %1, %0" : "+r"(x) : "r"(y));
    return x == veces ? (ahora() - inicio) / (double)veces : 0;
}

double productos(void) {
    long x = 1, y = 3;
    double inicio = ahora();
    for (long i = 0; i < veces; i++)
        __asm__("imul %1, %0" : "+r"(x) : "r"(y));
    return x != 0 ? (ahora() - inicio) / (double)veces : 0;
}

int main(void) {
    double suma = 1e9, producto = 1e9;
    for (int tanda = 0; tanda < 20000; tanda++) {
        double s = sumas(), p = productos();
        if (s < suma) suma = s;
        if (p < producto) producto = p;
    }
    printf("%.3f ns por suma\n%.3f ns por producto\n", suma, producto);
    return 0;
}
