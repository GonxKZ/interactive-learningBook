#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { NODOS = 1 << 18 };

struct nodo { struct nodo *siguiente; long valor; char relleno[48]; };

// region: recorridos
[[gnu::noinline]] static long por_las_senas(const struct nodo *n) {
    long suma = 0;
    for (; n != NULL; n = n->siguiente) suma += n->valor;
    return suma;
}

[[gnu::noinline]] static long por_la_lista_de_paradas(const struct nodo *nodos, const uint32_t *orden) {
    long suma = 0;
    for (int i = 0; i < NODOS; i++) suma += nodos[orden[i]].valor;
    return suma;
}
// endregion

int main(int cuantos, char *argumentos[]) {
    if (cuantos != 3) return 1;
    struct nodo *nodos = aligned_alloc(64, NODOS * sizeof *nodos);
    uint32_t *orden = malloc(NODOS * sizeof *orden);
    if (nodos == NULL || orden == NULL) return 1;
    for (uint32_t i = 0; i < NODOS; i++) orden[i] = i;
    uint64_t azar = 2026;
    for (int i = NODOS - 1; i > 0 && strcmp(argumentos[1], "barajados") == 0; i--) {
        azar ^= azar << 13, azar ^= azar >> 7, azar ^= azar << 17;
        int j = azar % (i + 1);
        uint32_t otro = orden[i];
        orden[i] = orden[j];
        orden[j] = otro;
    }
    for (int i = 0; i < NODOS; i++)
        nodos[orden[i]] = (struct nodo){.siguiente = i + 1 < NODOS ? &nodos[orden[i + 1]] : NULL, .valor = i};
    printf("%ld\n", strcmp(argumentos[2], "senas") == 0 ? por_las_senas(&nodos[orden[0]])
                                                       : por_la_lista_de_paradas(nodos, orden));
    free(orden);
    free(nodos);
}
