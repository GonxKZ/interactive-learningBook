#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *notas = malloc(4 * sizeof(int));
    char *otro = malloc(24);
    notas[0] = 9;
    int *primera = &notas[0];

    notas = realloc(notas, 100 * sizeof(int));
    notas[0] = 5;
    printf("notas[0] = %d, *primera = %d\n", notas[0], *primera);
    free(otro);
    free(notas);
}
