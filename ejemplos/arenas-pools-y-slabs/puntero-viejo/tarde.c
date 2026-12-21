#include "arena.h"

int main(void) {
    int *vida = pedir(sizeof *vida);
    *vida = 100;
    vaciar();
    int *monedas = pedir(sizeof *monedas);
    *monedas = 7;
    printf("vida = %d\n", *vida);
}
