#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *vidas = malloc(sizeof(int));
    *vidas = 3;
    free(vidas);
    printf("%d\n", *vidas);
}
