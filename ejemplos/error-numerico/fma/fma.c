#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    float x = argc > 1 ? atof(argv[1]) : 1.0008f;
    float dos = x * x - 1;
    float uno = fmaf(x, x, -1);
    double exacto = (double)x * x - 1;
    printf("x * x - 1:      %.10f\n", dos);
    printf("fmaf(x, x, -1): %.10f\n", uno);
    printf("exacto:         %.10f\n", exacto);
}
