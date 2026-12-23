#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    float x = argc > 1 ? atof(argv[1]) : 0.1f;
    float y = x;
    float resta = x * x - y * y;
    printf("%g, y su raíz es %g\n", resta, sqrtf(resta));
}
