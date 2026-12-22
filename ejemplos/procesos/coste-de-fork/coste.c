#include <spawn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

extern char **environ;
static char *orden[] = {"/bin/true", nullptr};

// region: metodos
static pid_t con_fork(void) {
    pid_t pid = fork();
    if (pid == 0) {
        execv(orden[0], orden);
        _exit(127);
    }
    return pid;
}

static pid_t con_spawn(void) {
    pid_t pid;
    posix_spawn(&pid, orden[0], nullptr, nullptr, orden, environ);
    return pid;
}
// endregion

static double milisegundos(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec * 1e3 + (double)t.tv_nsec / 1e6;
}

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

static double mediana(pid_t (*crear)(void)) {
    enum { VECES = 41 };
    double t[VECES];
    for (int i = 0; i < VECES; i++) {
        double antes = milisegundos();
        pid_t pid = crear();
        t[i] = milisegundos() - antes;
        waitpid(pid, nullptr, 0);
    }
    qsort(t, VECES, sizeof t[0], compara);
    return t[VECES / 2];
}

int main(void) {
    const size_t MiB = 1024 * 1024;
    size_t tamanos[] = {0, 64, 256, 1024};
    printf("%10s %12s %14s\n", "memoria", "fork (ms)", "spawn (ms)");
    for (int i = 0; i < 4; i++) {
        size_t n = tamanos[i] * MiB;
        char *p = nullptr;
        if (n > 0) {
            p = mmap(nullptr, n, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
            madvise(p, n, MADV_NOHUGEPAGE);
            memset(p, 1, n);
        }
        printf("%6zu MiB %12.3f %14.3f\n", tamanos[i], mediana(con_fork), mediana(con_spawn));
        if (n > 0) munmap(p, n);
    }
    return 0;
}
