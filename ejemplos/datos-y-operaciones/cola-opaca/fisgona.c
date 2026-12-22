#include "cola.h"
#include <stdio.h>

int main(void) {
    struct cola *c = cola_crear();
    printf("%d de %zu bytes\n", c->cuantos, sizeof *c);
}
