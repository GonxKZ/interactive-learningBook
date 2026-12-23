#include <stdio.h>
#include "particulas.h"

int main(void) {
    struct particula *sigo = &mundo[2];
    for (int paso = 1; paso <= 5; paso++) {
        for (int i = 0; i < cuantas; i++) {
            avanza(&mundo[i], 1);
            if (mundo[i].edad == 8) quita(i);
        }
        printf("paso %d: x = %.0f\n", paso, sigo->x);
    }
}
