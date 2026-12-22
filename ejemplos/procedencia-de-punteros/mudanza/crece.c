#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *notas = malloc(4 * sizeof *notas);
    if (notas == nullptr) return 1;
    int *primera = notas;
    uintptr_t antes = (uintptr_t)notas;

    int *mayor = realloc(notas, 8 * sizeof *notas);
    if (mayor == nullptr) return 1;
    if ((uintptr_t)mayor != antes) return puts("se ha movido");

    *primera = 5;
    mayor[0] = 9;
    printf("primera: %d, mayor[0]: %d\n", *primera, mayor[0]);
    free(mayor);
}
