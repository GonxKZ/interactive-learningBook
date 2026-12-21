#include "arena.h"

int main(void) {
    zona = malloc(CABIDA);
    if (zona == nullptr) return 1;
    int *vida = pedir(sizeof *vida);
    *vida = 100;
    vaciar();
    printf("vida = %d\n", *vida);
    int *monedas = pedir(sizeof *monedas);
    *monedas = 7;
    printf("vida = %d\n", *vida);
}
