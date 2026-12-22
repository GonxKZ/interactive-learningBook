#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

static void *nada(void *) { return nullptr; }

static double microsegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e6 + (double)t.tv_nsec / 1e3;
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

static void un_hilo(void) {
    pthread_t h;
    pthread_create(&h, nullptr, nada, nullptr);
    pthread_join(h, nullptr);
}

static void un_proceso(void) {
    pid_t pid = fork();
    if (pid == 0) _exit(0);
    waitpid(pid, nullptr, 0);
}

static double mediana(void (*crear)(void)) {
    enum { VECES = 201 };
    static double t[VECES];
    for (int i = 0; i < VECES; i++) {
        double antes = microsegundos();
        crear();
        t[i] = microsegundos() - antes;
    }
    qsort(t, VECES, sizeof t[0], compara);
    return t[VECES / 2];
}

int main(void) {
    const size_t MiB = 1024 * 1024;
    size_t tamanos[] = {0, 256};
    printf("%10s %12s %14s\n", "memoria", "hilo (µs)", "proceso (µs)");
    for (int i = 0; i < 2; i++) {
        size_t n = tamanos[i] * MiB;
        char *p = nullptr;
        if (n > 0) {
            p = mmap(nullptr, n, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
            madvise(p, n, MADV_NOHUGEPAGE);
            memset(p, 1, n);
        }
        printf("%6zu MiB %11.1f %13.1f\n", tamanos[i], mediana(un_hilo), mediana(un_proceso));
    }
    return 0;
}
