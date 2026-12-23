#include <stdint.h>
#include <stdio.h>
#include <sys/mman.h>
#include <time.h>

enum { FILAS = 2048, COLUMNAS = 4112, VECES = 15, DOS_MIB = 2 * 1024 * 1024 };

static double ns(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// region: recorridos
static long por_filas(int a[FILAS][COLUMNAS]) {
    long suma = 0;
    for (int i = 0; i < FILAS; i++)
        for (int j = 0; j < COLUMNAS; j++)
            suma += a[i][j];
    return suma;
}

static long por_columnas(int a[FILAS][COLUMNAS]) {
    long suma = 0;
    for (int j = 0; j < COLUMNAS; j++)
        for (int i = 0; i < FILAS; i++)
            suma += a[i][j];
    return suma;
}
// endregion

static double medir(long (*recorrer)(int[FILAS][COLUMNAS]), int a[FILAS][COLUMNAS]) {
    double mejor = 1e18;
    for (int v = 0; v < VECES; v++) {
        double antes = ns();
        volatile long suma = recorrer(a);
        double tarda = ns() - antes;
        (void)suma;
        if (tarda < mejor) mejor = tarda;
    }
    return mejor / ((double)FILAS * COLUMNAS);
}

int main(void) {
    int consejos[] = {MADV_NOHUGEPAGE, MADV_HUGEPAGE};
    const char *nombres[] = {"páginas de 4 KiB", "páginas de 2 MiB"};
    printf("%-18s por filas   por columnas\n", "");
    for (int c = 0; c < 2; c++) {
        size_t bytes = sizeof(int[FILAS][COLUMNAS]) + DOS_MIB;
        char *p = mmap(NULL, bytes + DOS_MIB, PROT_READ | PROT_WRITE,
                       MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
        p += DOS_MIB - (uintptr_t)p % DOS_MIB;
        madvise(p, bytes, consejos[c]);
        int (*a)[COLUMNAS] = (int (*)[COLUMNAS])p;
        for (int i = 0; i < FILAS; i++)
            for (int j = 0; j < COLUMNAS; j++)
                a[i][j] = i ^ j;
        printf("%-18s %6.2f ns %10.2f ns\n", nombres[c], medir(por_filas, a), medir(por_columnas, a));
    }
}
