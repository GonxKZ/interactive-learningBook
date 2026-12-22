#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

enum { RATOS = 2000, VUELTAS = 50 };

static int ida[2], vuelta[2];

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e9 + (double)t.tv_nsec;
}

static void fija(int procesador) {
    cpu_set_t c;
    CPU_ZERO(&c);
    CPU_SET(procesador, &c);
    sched_setaffinity(0, sizeof c, &c);
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

/* Lo que tarda una vuelta. Se queda con los ratos rápidos, en los que no ha entrado ningún otro programa. */
static double mide(bool (*una_vuelta)(void)) {
    static double t[RATOS];
    for (int r = 0; r < RATOS; r++) {
        double antes = ahora();
        for (int i = 0; i < VUELTAS; i++)
            if (!una_vuelta()) return -1;
        t[r] = (ahora() - antes) / VUELTAS;
    }
    qsort(t, RATOS, sizeof t[0], compara);
    return t[RATOS / 10];
}

// region: vueltas
static bool pasa(int de, int a) {
    char b;
    return read(de, &b, 1) == 1 && write(a, &b, 1) == 1;
}

/* Las cuatro llamadas las hace el mismo, y nadie tiene que esperar. */
static bool a_solas(void) {
    return write(ida[1], "", 1) == 1 && pasa(ida[0], vuelta[1]) && read(vuelta[0], &(char){0}, 1) == 1;
}

/* Dos las hago yo y dos las hace el otro, y cada uno se duerme hasta que el otro escribe. */
static bool con_otro(void) {
    return write(ida[1], "", 1) == 1 && read(vuelta[0], &(char){0}, 1) == 1;
}

static void *el_otro(void *) {
    for (int i = 0; i < RATOS * VUELTAS && pasa(ida[0], vuelta[1]); i++) ;
    return nullptr;
}
// endregion

static double con_un_hilo(void) {
    pthread_t h;
    pthread_create(&h, nullptr, el_otro, nullptr);
    double t = mide(con_otro);
    pthread_join(h, nullptr);
    return t;
}

static double con_un_proceso(void) {
    pid_t pid = fork();
    if (pid == 0) {
        el_otro(nullptr);
        _exit(0);
    }
    double t = mide(con_otro);
    waitpid(pid, nullptr, 0);
    return t;
}

int main(void) {
    if (pipe(ida) != 0 || pipe(vuelta) != 0) return 1;
    fija(0);
    double solas = mide(a_solas), hilos = con_un_hilo(), procesos = con_un_proceso();
    printf("cuatro llamadas, sin cambiar de nadie  %6.0f ns\n", solas);
    printf("ida y vuelta entre dos hilos           %6.0f ns, %5.0f ns por cambio\n", hilos, (hilos - solas) / 2);
    printf("ida y vuelta entre dos procesos        %6.0f ns, %5.0f ns por cambio\n", procesos, (procesos - solas) / 2);
    return 0;
}
