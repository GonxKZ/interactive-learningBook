#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *puntos = malloc(4 * sizeof(int));
    printf("%d\n", puntos[2]);
    free(puntos);
}
