#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

int filtrar(const uint8_t *v, int n, uint8_t *fuera); // en filtrar.c

double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

#define PASADAS 20

// region: repetir
// Apunta en `menor` lo menos que ha tardado cada pasada por n números nuevos.
void repite(int n, double menor[PASADAS]) {
    static uint8_t v[256000], fuera[256000];
    for (int i = 0; i < n; i++)
        v[i] = rand() >> 8;
    for (int p = 0; p < PASADAS; p++) {
        double antes = nanosegundos();
        filtrar(v, n, fuera);
        double tarda = nanosegundos() - antes;
        if (tarda < menor[p])
            menor[p] = tarda;
    }
}
// endregion

int main(void) {
    srand(1);
    printf("números   pasada 1   pasada 2   pasada 5   pasada 20\n");
    for (int n = 1000; n <= 256000; n *= 4) {
        double menor[PASADAS];
        for (int p = 0; p < PASADAS; p++)
            menor[p] = 1e12;
        for (int vez = 0; vez < 40; vez++)
            repite(n, menor);
        printf("%7d", n);
        for (int p = 1; p <= PASADAS; p = p == 1 ? 2 : p == 2 ? 5 : p * 4)
            printf("  %6.2f ns", menor[p - 1] / n);
        printf("\n");
    }
}
