#include <stdio.h>
#include <stdlib.h>

int main() {
    char *caja = malloc(8);
    int *hueco = (int *)(caja + 6);
    *hueco = 1;
    puts("escritos los bytes 6 a 9 de una caja de 8");
    free(caja);
}
