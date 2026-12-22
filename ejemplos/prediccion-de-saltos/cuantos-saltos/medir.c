#include <stdio.h>
#include <time.h>

void cadena(void); // SALTOS saltos seguidos y un ret

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

int main(void) {
    double menor = 1e12;
    for (int vez = 0; vez < 3000; vez++) {
        double antes = nanosegundos();
        cadena();
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    printf("%6d saltos: %.2f ns cada uno\n", SALTOS, menor / SALTOS);
}
