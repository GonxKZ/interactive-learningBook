#include <stdio.h>
#include "particulas.h"

int main(void) {
    struct particula p = {.id = 7, .y = 1, .vx = 1, .viva = true};
    for (int i = 1; i <= 3; i++) {
        avanza(&p, 0.25f);
        printf("paso %d: x=%.4f y=%.4f rapidez=%.4f\n",
               i, p.x, p.y, rapidez(&p));
    }
    printf("pasos dados: %d; una partícula ocupa %zu bytes\n",
           pasos_dados, sizeof p);
}
