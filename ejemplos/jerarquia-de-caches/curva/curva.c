#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>

enum { PASADAS = 7, TANDAS = 20, PASOS = 50'000 };
static const size_t MENOR = 1 << 13, MAYOR = 1 << 28;

struct nodo { struct nodo *siguiente; char relleno[56]; };

static struct nodo *volatile ultimo;

/* Cierra los nodos en un solo círculo, en el orden en que están o barajado. */
static void enlazar(struct nodo *nodos, size_t cuantos, bool barajar) {
    static uint64_t azar = 2026;
    for (size_t i = 0; i < cuantos; i++)
        nodos[i].siguiente = &nodos[barajar ? i : (i + 1) % cuantos];
    if (!barajar) return;
    for (size_t i = cuantos - 1; i > 0; i--) {
        azar ^= azar << 13, azar ^= azar >> 7, azar ^= azar << 17;
        size_t j = azar % i;
        struct nodo *otro = nodos[i].siguiente;
        nodos[i].siguiente = nodos[j].siguiente;
        nodos[j].siguiente = otro;
    }
}

// region: medir
static double nanosegundos_por_salto(struct nodo *nodos, size_t cuantos) {
    struct nodo *aqui = nodos;
    for (size_t i = 0; i < cuantos && i < 1 << 18; i++)
        aqui = aqui->siguiente;  /* una vuelta de calentamiento */
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int paso = 0; paso < PASOS; paso++)
            aqui = aqui->siguiente;
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    ultimo = aqui;
    return menor / PASOS;
}
// endregion

int main(void) {
    static const struct { const char *nombre; bool barajar; int paginas; } series[] = {
        {"en-orden", false, MADV_NOHUGEPAGE},
        {"al-azar", true, MADV_NOHUGEPAGE},
        {"al-azar-2MiB", true, MADV_HUGEPAGE},
    };
    static double medida[3][64][PASADAS];
    for (int pasada = 0; pasada < PASADAS; pasada++)
        for (int s = 0; s < 3; s++) {
            struct nodo *nodos = aligned_alloc(1 << 21, MAYOR);
            if (nodos == NULL || madvise(nodos, MAYOR, series[s].paginas) != 0) return 1;
            int k = 0;
            for (size_t bytes = MENOR; bytes <= MAYOR; bytes = bytes & (bytes - 1) ? bytes / 3 * 4 : bytes / 2 * 3) {
                enlazar(nodos, bytes / sizeof *nodos, series[s].barajar);
                medida[s][k++][pasada] = nanosegundos_por_salto(nodos, bytes / sizeof *nodos);
            }
            free(nodos);
        }
    for (int s = 0; s < 3; s++) {
        int k = 0;
        for (size_t bytes = MENOR; bytes <= MAYOR; bytes = bytes & (bytes - 1) ? bytes / 3 * 4 : bytes / 2 * 3) {
            printf("%s %zu", series[s].nombre, bytes / 1024);
            for (int pasada = 0; pasada < PASADAS; pasada++) printf(" %.2f", medida[s][k][pasada]);
            puts("");
            k++;
        }
    }
}
