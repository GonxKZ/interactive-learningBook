#define _GNU_SOURCE
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <time.h>
#include <unistd.h>

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

int main(void) {
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(3, &una);
    sched_setaffinity(0, sizeof una, &una);

    pid_t vecino = fork();
    if (vecino == 0)
        for (;;) ;

    sleep(1);
    // region: mira
    double empieza = ahora(), antes = empieza;
    for (int visto = 0; visto < 8;) {
        double t = ahora();
        if (t - antes > 1) {
            printf("corro %4.1f ms y paro %4.1f ms\n", antes - empieza, t - antes);
            empieza = t;
            visto++;
        }
        antes = t;
    }
    // endregion
    kill(vecino, SIGKILL);
    return 0;
}
