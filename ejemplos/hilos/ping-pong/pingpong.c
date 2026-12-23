#define _GNU_SOURCE
#include <linux/futex.h>
#include <pthread.h>
#include <sched.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/syscall.h>
#include <time.h>
#include <unistd.h>

enum { RATOS = 2000, VUELTAS = 50 };

static atomic_uint turno;  // 0 si le toca a main, 1 si le toca al otro

// region: turno
static void espera_mi_turno(unsigned mio) {
    unsigned visto;
    while ((visto = atomic_load(&turno)) != mio)
        syscall(SYS_futex, &turno, FUTEX_WAIT_PRIVATE, visto, nullptr, nullptr, 0);
}

static void cede_el_turno(unsigned suyo) {
    atomic_store(&turno, suyo);
    syscall(SYS_futex, &turno, FUTEX_WAKE_PRIVATE, 1, nullptr, nullptr, 0);
}

static void *el_otro(void *) {
    for (int i = 0; i < RATOS * VUELTAS; i++) {
        espera_mi_turno(1);
        cede_el_turno(0);
    }
    return nullptr;
}
// endregion

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(void) {
    cpu_set_t c;
    CPU_ZERO(&c);
    CPU_SET(0, &c);
    sched_setaffinity(0, sizeof c, &c);

    static double t[RATOS];
    pthread_t h;
    pthread_create(&h, nullptr, el_otro, nullptr);
    for (int r = 0; r < RATOS; r++) {
        double antes = ahora();
        for (int i = 0; i < VUELTAS; i++) {
            cede_el_turno(1);
            espera_mi_turno(0);
        }
        t[r] = (ahora() - antes) / VUELTAS;
    }
    pthread_join(h, nullptr);
    qsort(t, RATOS, sizeof t[0], compara);
    printf("ida y vuelta entre dos hilos, con un futex  %.0f ns\n", t[RATOS / 10]);
    return 0;
}
