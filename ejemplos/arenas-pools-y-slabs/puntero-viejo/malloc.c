#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *vida = malloc(sizeof *vida);
    if (vida == nullptr) return 1;
    *vida = 100;
    free(vida);
    int *monedas = malloc(sizeof *monedas);
    if (monedas == nullptr) return 1;
    *monedas = 7;
    printf("vida = %d\n", *vida);
    free(monedas);
}
