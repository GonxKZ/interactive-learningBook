#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *notas = (int *)malloc(3 * sizeof *notas);
    if (notas == NULL) return 1;
    notas[0] = 7;
    printf("%d\n", notas[0]);
    free(notas);
}
