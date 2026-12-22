#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { PAGINAS = 512, VUELTAS = 5000 };

static double ns(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// region: otro
static int ida[2], vuelta[2];        // dos tuberías

// El otro: espera un byte, lo devuelve y vuelve a esperar. No toca nada más.
static void *otro(void *nada) {
    char c;
    while (read(ida[0], &c, 1) == 1 && write(vuelta[1], &c, 1) == 1) {}
    return nada;
}
// endregion

static int comparar(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(int argc, char **argv) {
    if (argc != 2) return 2;
    char *region = mmap(NULL, PAGINAS * 4096, PROT_READ | PROT_WRITE,
                        MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    madvise(region, PAGINAS * 4096, MADV_NOHUGEPAGE);
    if (pipe(ida) != 0 || pipe(vuelta) != 0) return 1;

    pthread_t h;
    if (strcmp(argv[1], "hilo") == 0) pthread_create(&h, NULL, otro, NULL);
    else if (fork() == 0) {
        close(ida[1]);               // así, cuando el padre acabe, read devolverá 0
        otro(NULL);
        _exit(0);
    }

    // Un circuito por una línea de cada página, en orden revuelto, como en salta.c.
    static int orden[PAGINAS], linea[PAGINAS];
    for (int i = 0; i < PAGINAS; i++) { orden[i] = i; linea[i] = rand() % 64; }
    for (int i = PAGINAS - 1; i > 0; i--) {
        int j = rand() % i, x = orden[i];
        orden[i] = orden[j];
        orden[j] = x;
    }
    void **p = NULL;
    for (int i = 0; i < PAGINAS; i++) {
        int esta = orden[i], otra = orden[(i + 1) % PAGINAS];
        p = (void **)(region + esta * 4096 + linea[esta] * 64);
        *p = region + otra * 4096 + linea[otra] * 64;
    }

    // region: medir
    static double tarda[VUELTAS];
    for (int v = 0; v < VUELTAS; v++) {
        for (int i = 0; i < PAGINAS; i++) p = *p;       // las 512 traducciones, recién usadas
        char c = 'x';
        if (write(ida[1], &c, 1) != 1) return 1;        // le toca al otro
        if (read(vuelta[0], &c, 1) != 1) return 1;      // y vuelve a tocarme a mí
        double antes = ns();
        for (int i = 0; i < PAGINAS; i++) p = *p;       // ¿siguen ahí?
        tarda[v] = (ns() - antes) / PAGINAS;
    }
    // endregion
    __asm__ volatile("" : : "r"(p));
    qsort(tarda, VUELTAS, sizeof tarda[0], comparar);
    printf("el otro es un %-7s  mediana %.1f ns por página (la mitad central, de %.1f a %.1f)\n",
           argv[1], tarda[VUELTAS / 2], tarda[VUELTAS / 4], tarda[VUELTAS * 3 / 4]);
}
