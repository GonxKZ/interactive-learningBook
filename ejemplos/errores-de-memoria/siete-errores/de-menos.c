#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *puntos = malloc(4);
    for (int i = 0; i < 4; i++)
        puntos[i] = i;
    printf("%d\n", puntos[3]);
    free(puntos);
}
