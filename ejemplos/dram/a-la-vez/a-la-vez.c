#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

struct nodo { struct nodo *sig; char relleno[56]; };  // 64 bytes: una línea de caché
enum { NODOS = 8 << 20, SALTOS = 1 << 20, INTENTOS = 8 };

static double ahora(void) {  // en nanosegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// region: seguir
static double seguir(struct nodo **p, int listas) {
    double antes = ahora();
    for (int salto = 0; salto < SALTOS / listas; salto++)
        for (int k = 0; k < listas; k++) p[k] = p[k]->sig;  // un paso en cada lista
    return (ahora() - antes) / SALTOS;                      // nanosegundos por línea leída
}
// endregion

// region: seguido
static long total;  // se usa al final: si nadie mirase la suma, el compilador no la haría

static double seguido(const long *x, size_t cuantos) {
    long a = 0, b = 0, c = 0, d = 0;
    double antes = ahora();
    for (size_t i = 0; i < cuantos; i += 4) {
        a += x[i];
        b += x[i + 1];
        c += x[i + 2];
        d += x[i + 3];
    }
    double tarda = ahora() - antes;
    total += a + b + c + d;
    return tarda / NODOS;
}
// endregion

static double menor(double x, double y) { return x < y ? x : y; }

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

    for (int listas = 1; listas <= 32; listas *= 2) {
        struct nodo *p[32];
        for (int k = 0; k < listas; k++) p[k] = &zona[orden[(long)k * NODOS / listas]];
        double mejor = 1e9;  // de varios intentos, el que menos ha molestado el resto de la máquina
        for (int i = 0; i < INTENTOS; i++) mejor = menor(mejor, seguir(p, listas));
        printf("%2d listas: una línea cada %5.1f ns, %5.2f GB/s\n", listas, mejor, 64 / mejor);
    }

    double mejor = 1e9;
    for (int i = 0; i < INTENTOS; i++)
        mejor = menor(mejor, seguido((const long *)zona, bytes / sizeof(long)));
    if (total == 1) return 1;
    printf("de seguido: una línea cada %5.1f ns, %5.2f GB/s\n", mejor, 64 / mejor);
}
