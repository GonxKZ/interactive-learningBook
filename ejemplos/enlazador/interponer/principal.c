#include <stdio.h>
#include "particulas.h"

float energia(const struct particula *p);

int main(void) {
    struct particula p = {.vx = 3, .vy = 4};
    printf("rapidez %g, energía %g\n", rapidez(&p), energia(&p));
}
