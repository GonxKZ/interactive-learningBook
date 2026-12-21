#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

struct nodo { struct nodo *sig; char relleno[56]; };  // 64 bytes: una línea de caché
enum { NODOS = 8 << 20, SALTOS = 1 << 21 };

static double ahora(void) {  // en nanosegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

int main(void) {
    size_t bytes = NODOS * sizeof(struct nodo);
    struct nodo *zona = aligned_alloc(2ul << 20, bytes);
    int *orden = malloc(NODOS * sizeof *orden);
    if (zona == NULL || orden == NULL) return 1;
    madvise(zona, bytes, MADV_HUGEPAGE);

    for (int i = 0; i < NODOS; i++) orden[i] = i;
    for (int i = NODOS - 1; i > 0; i--) {  // baraja
        int j = (int)(((long)rand() << 16 ^ rand()) % (i + 1));
        int otro = orden[i];
        orden[i] = orden[j];
        orden[j] = otro;
    }
    for (int i = 0; i < NODOS; i++) zona[orden[i]].sig = &zona[orden[(i + 1) % NODOS]];

    // region: listas
    for (int listas = 1; listas <= 32; listas *= 2) {
        struct nodo *p[32];
        for (int k = 0; k < listas; k++) p[k] = &zona[orden[(long)k * NODOS / listas]];
        double antes = ahora();
        for (int salto = 0; salto < SALTOS / listas; salto++)
            for (int k = 0; k < listas; k++) p[k] = p[k]->sig;
        double por_linea = (ahora() - antes) / SALTOS;
        for (int k = 0; k < listas; k++) if (p[k] == NULL) return 1;  // que el compilador no lo quite
        printf("%2d listas: una línea cada %6.1f ns, %5.2f GB/s\n", listas, por_linea, 64 / por_linea);
    }
    // endregion

    double suma = 0, antes = ahora();
    for (int vuelta = 0; vuelta < 4; vuelta++) {
        long a = 0, b = 0, c = 0, d = 0;
        const long *x = (const long *)zona;
        for (size_t i = 0; i < bytes / sizeof(long); i += 4) {
            a += x[i];
            b += x[i + 1];
            c += x[i + 2];
            d += x[i + 3];
        }
        suma += a + b + c + d;
    }
    double seguido = (ahora() - antes) / (4.0 * NODOS);
    if (suma == 1) return 1;
    printf(" todo seguido: una línea cada %5.1f ns, %5.2f GB/s\n", seguido, 64 / seguido);
}
