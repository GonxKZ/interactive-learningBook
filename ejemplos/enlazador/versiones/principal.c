#include <stdio.h>
#include "particulas.h"

int main(void) {
    struct particula p = {.vx = 3, .vy = 4};
    printf("rapidez %g\n", rapidez(&p));
}
