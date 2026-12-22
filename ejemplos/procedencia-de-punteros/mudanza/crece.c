#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *notas = malloc(4 * sizeof *notas);
    int *primera = notas;
    notas = realloc(notas, 8 * sizeof *notas);
    if (primera != notas) return puts("se ha movido");

    *primera = 5;
    notas[0] = 9;
    printf("primera: %d, notas[0]: %d\n", *primera, notas[0]);
    free(notas);
}
