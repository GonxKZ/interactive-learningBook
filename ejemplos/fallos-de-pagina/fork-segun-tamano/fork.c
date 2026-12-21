#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

enum { MIB = 1024 * 1024, VECES = 11 };

static double us(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e6 + t.tv_nsec / 1e3;
}

static int comparar(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(void) {
    printf("el padre ha escrito en   fork tarda\n");
    long casos[] = {0, 16, 64, 256, 1024};
    for (int c = 0; c < 5; c++) {
        size_t bytes = casos[c] * MIB;
        char *p = NULL;
        if (bytes > 0) {
            p = mmap(NULL, bytes, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
            madvise(p, bytes, MADV_NOHUGEPAGE);
            for (size_t i = 0; i < bytes; i += 4096) p[i] = 1;
        }

        double tarda[VECES];
        for (int v = 0; v < VECES; v++) {
            double antes = us();
            pid_t hijo = fork();
            if (hijo == 0) _exit(0);             // el hijo se va sin hacer nada
            tarda[v] = us() - antes;             // solo la llamada, vista desde el padre
            waitpid(hijo, NULL, 0);
        }
        qsort(tarda, VECES, sizeof tarda[0], comparar);
        printf("%12ld MiB %15.0f µs\n", casos[c], tarda[VECES / 2]);
        if (p) munmap(p, bytes);
    }
}
