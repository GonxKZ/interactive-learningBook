#define _GNU_SOURCE
#include <linux/sched/types.h>
#include <sched.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>

enum { VECES = 400, OTROS = 4 };

static double en_ms(clockid_t reloj) {
    struct timespec t;
    clock_gettime(reloj, &t);
    return t.tv_sec * 1e3 + t.tv_nsec / 1e6;
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

// region: porcion
static void pide_porcion(unsigned long long ns) {
    struct sched_attr a = {.size = sizeof a, .sched_policy = SCHED_OTHER, .sched_runtime = ns};
    if (syscall(SYS_sched_setattr, 0, &a, 0) != 0) perror("sched_setattr");
}
// endregion

static double mide(unsigned long long ns) {
    static double tarde[VECES];
    pide_porcion(ns);
    // region: bucle
    for (int i = 0; i < VECES; i++) {
        double cita = en_ms(CLOCK_MONOTONIC) + 10;
        nanosleep(&(struct timespec){.tv_nsec = 10'000'000}, nullptr);
        tarde[i] = en_ms(CLOCK_MONOTONIC) - cita;
        double gastado = en_ms(CLOCK_PROCESS_CPUTIME_ID);
        while (en_ms(CLOCK_PROCESS_CPUTIME_ID) - gastado < 0.2) ;
    }
    // endregion
    qsort(tarde, VECES, sizeof tarde[0], compara);
    return tarde[VECES / 2];
}

int main(void) {
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(3, &una);
    sched_setaffinity(0, sizeof una, &una);
    pid_t otros[OTROS];
    for (int i = 0; i < OTROS; i++)
        if ((otros[i] = fork()) == 0)
            for (;;) ;
    printf("con porciones de 2,8 ms llega %.2f ms tarde\n", mide(2'800'000));
    printf("con porciones de 0,1 ms llega %.2f ms tarde\n", mide(100'000));
    for (int i = 0; i < OTROS; i++) kill(otros[i], SIGKILL);
    return 0;
}
