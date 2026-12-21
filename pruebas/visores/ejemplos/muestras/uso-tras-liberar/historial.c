#include <stdio.h>
#include <stdlib.h>

// Guarda las tres últimas temperaturas. Al vaciarlo se libera el bloque, pero el puntero sigue ahí.
int main(void) {
    int *ultimas = malloc(3 * sizeof *ultimas);
    if (ultimas == NULL) return 1;
    ultimas[0] = 18;
    ultimas[1] = 21;
    ultimas[2] = 19;
    free(ultimas);
    printf("la más reciente: %d\n", ultimas[2]);
    return 0;
}
