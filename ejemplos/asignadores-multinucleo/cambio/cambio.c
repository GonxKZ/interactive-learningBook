#define _GNU_SOURCE
#include <dlfcn.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/resource.h>
#include <time.h>

constexpr int MAXIMO = 16;
constexpr int VIVOS = 4000;
constexpr int PASOS = 1'000'000;
constexpr int MESA = 1024;
constexpr int VECES = 25;

static _Atomic(void *) mesa[MESA];   // bloques que un hilo deja para que los libere otro
static int hilos;

// region: trabajar
static void *trabajar(void *dato) {
    uint32_t azar = (uint32_t)(uintptr_t)dato + 1;
    void **vivos = calloc(VIVOS, sizeof *vivos);
    for (int i = 0; i < PASOS / hilos; i++) {
        azar = azar * 1664525 + 1013904223;
        size_t cual = (azar >> 8) % VIVOS;
        char *nuevo = malloc((16u << (azar >> 29)) + (azar >> 20) % 16);   // de 16 a 2063 bytes
        *nuevo = 1;
        void *viejo = vivos[cual];
        vivos[cual] = nuevo;
        if (i % 8 == 0) viejo = atomic_exchange(&mesa[(azar >> 4) % MESA], viejo);
        free(viejo);
    }
    for (int i = 0; i < VIVOS; i++) free(vivos[i]);
    free(vivos);
    return nullptr;
}
// endregion

static double una_vez(void) {
    struct timespec a, b;
    pthread_t hilo[MAXIMO];
    clock_gettime(CLOCK_MONOTONIC, &a);
    for (int i = 0; i < hilos; i++) pthread_create(&hilo[i], nullptr, trabajar, (void *)(intptr_t)i);
    for (int i = 0; i < hilos; i++) pthread_join(hilo[i], nullptr);
    clock_gettime(CLOCK_MONOTONIC, &b);
    return (double)(b.tv_sec - a.tv_sec) * 1e3 + (double)(b.tv_nsec - a.tv_nsec) / 1e6;
}

int main(int, char **argumentos) {
    hilos = atoi(argumentos[1]);
    Dl_info biblioteca;
    dladdr((void *)malloc, &biblioteca);   // de qué biblioteca ha salido este malloc
    double mejor = una_vez();
    for (int vez = 1; vez < VECES; vez++) {
        double ms = una_vez();
        if (ms < mejor) mejor = ms;
    }
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    printf("%-18s %2d hilo%s %5.0f ms %5ld MiB en el peor momento\n",
           strrchr(biblioteca.dli_fname, '/') + 1, hilos, hilos == 1 ? " " : "s", mejor, uso.ru_maxrss / 1024);
}
