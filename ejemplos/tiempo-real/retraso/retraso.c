#include <errno.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { VECES = 10000, PERIODO = 1000000 };     // 1 ms, en nanosegundos

static int comparar(const void *a, const void *b) {
    long x = *(const long *)a, y = *(const long *)b;
    return (x > y) - (x < y);
}

int main(void) {
    static long retraso[VECES];
    // region: despertar
    struct timespec toca;
    clock_gettime(CLOCK_MONOTONIC, &toca);
    for (int i = 0; i < VECES; i++) {
        toca.tv_nsec += PERIODO;
        if (toca.tv_nsec >= 1000000000) {
            toca.tv_nsec -= 1000000000;
            toca.tv_sec++;
        }
        while (clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &toca, NULL) == EINTR) {}
        struct timespec llega;
        clock_gettime(CLOCK_MONOTONIC, &llega);
        retraso[i] = (llega.tv_sec - toca.tv_sec) * 1000000000 + llega.tv_nsec - toca.tv_nsec;
    }
    // endregion
    int tarde = 0;
    for (int i = 0; i < VECES; i++) tarde += retraso[i] > PERIODO;
    qsort(retraso, VECES, sizeof retraso[0], comparar);
    printf("retraso al despertar, en microsegundos\n");
    printf("  la mitad de las veces, menos de %8.1f\n", (double)retraso[VECES / 2] / 1000);
    printf("  99 de cada 100, menos de        %8.1f\n", (double)retraso[VECES / 100 * 99] / 1000);
    printf("  el peor de %d              %8.1f\n", VECES, (double)retraso[VECES - 1] / 1000);
    printf("despertares con más de un periodo de retraso: %d\n", tarde);

    double carga = 0;
    FILE *f = fopen("/proc/loadavg", "r");
    if (f != NULL && fscanf(f, "%lf", &carga) == 1) printf("tareas con ganas de correr: %.0f de media\n", carga);
    if (f != NULL) fclose(f);
}
