#include <stdint.h>
#include <stdio.h>
#include <time.h>

// region: lista
typedef struct Nodo {
    struct Nodo *siguiente;
    char         relleno[56];                    // cada nodo, en su línea de caché
} Nodo;

enum { NODOS = 256 };
static _Alignas(64) Nodo nodos[NODOS];

static Nodo *recorrer(Nodo *n) {
    for (int i = 0; i < NODOS; i++) n = n->siguiente;
    return n;
}
// endregion

static Nodo *volatile destino;
static unsigned char otra_cosa[1 << 26];         // 64 MiB, más que toda la caché

static long medir(void) {
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    destino = recorrer(&nodos[0]);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    return (despues.tv_sec - antes.tv_sec) * 1000000000 + despues.tv_nsec - antes.tv_nsec;
}

/** Enlaza los nodos en un orden revuelto: el 97 no divide a 256, así que pasa por todos. */
static void enlazar(void) {
    for (int i = 0; i < NODOS; i++) nodos[i].siguiente = &nodos[(i + 97) % NODOS];
}

int main(void) {
    enlazar();
    long caliente = 1000000000, frio = 1000000000;
    for (int i = 0; i < 2000; i++) {
        long t = medir();
        if (t < caliente) caliente = t;
    }
    for (int i = 0; i < 20; i++) {
        for (size_t j = 0; j < sizeof otra_cosa; j += 64) otra_cosa[j]++;
        long t = medir();
        if (t < frio) frio = t;
    }
    printf("recorrer 256 nodos que acabamos de usar:       %6ld ns\n", caliente);
    printf("lo mismo después de recorrer otros 64 MiB:     %6ld ns\n", frio);
}
