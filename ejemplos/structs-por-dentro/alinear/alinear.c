#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

struct contador { alignas(64) long vueltas; };

// Cuántos bytes hay desde el último múltiplo de 64.
static size_t sobra(const void *p) { return (uintptr_t)p % 64; }

int main(void) {
    struct contador fila[4];
    printf("uno, %zu bytes; los cuatro, %zu\n", sizeof fila[0],
           sizeof fila);
    printf("en la pila sobran:");
    for (int i = 0; i < 4; i++) printf(" %zu", sobra(&fila[i]));

    printf("\ncon malloc:       ");
    for (int i = 0; i < 4; i++) printf(" %zu", sobra(malloc(64)));

    printf("\ncon aligned_alloc:");
    for (int i = 0; i < 4; i++)
        printf(" %zu", sobra(aligned_alloc(64, sizeof(struct contador))));
    printf("\n");
}
