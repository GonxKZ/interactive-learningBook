#define _GNU_SOURCE
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { HIJOS = 4 };

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

int main(void) {
    cpu_set_t todas, una;
    sched_getaffinity(0, sizeof todas, &todas);
    CPU_ZERO(&una);
    CPU_SET(3, &una);
    sched_setaffinity(0, sizeof una, &una);

    volatile int *donde = mmap(nullptr, 4096, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0);
    pid_t hijo[HIJOS];
    for (int i = 0; i < HIJOS; i++)
        if ((hijo[i] = fork()) == 0)
            for (;;) donde[i] = sched_getcpu();
    sleep(1);

    // region: suelta
    for (int i = 0; i < HIJOS; i++) sched_setaffinity(hijo[i], sizeof todas, &todas);
    double empieza = ahora();
    int antes[HIJOS] = {-1, -1, -1, -1};
    while (ahora() - empieza < 300) {
        bool cambia = false;
        for (int i = 0; i < HIJOS; i++) {
            int cpu = donde[i];
            cambia = cambia || cpu != antes[i];
            antes[i] = cpu;
        }
        if (cambia) printf("%6.1f ms: %2d %2d %2d %2d\n", ahora() - empieza, antes[0], antes[1], antes[2], antes[3]);
    }
    // endregion
    for (int i = 0; i < HIJOS; i++) kill(hijo[i], SIGKILL);
    return 0;
}
