#include <math.h>
#include <stdio.h>
#include <stdlib.h>

float heron(float a, float b, float c) {
    float s = (a + b + c) / 2;
    return sqrtf(s * (s - a) * (s - b) * (s - c));
}

/* a es el lado más largo y c el más corto. Los paréntesis no sobran. */
float kahan(float a, float b, float c) {
    return sqrtf((a + (b + c)) * (c - (a - b)) * (c + (a - b)) * (a + (b - c))) / 4;
}

int main(int argc, char *argv[]) {
    double a = argc == 4 ? atof(argv[1]) : 5000000;
    double b = argc == 4 ? atof(argv[2]) : 4999999;
    double c = argc == 4 ? atof(argv[3]) : 1.25;
    printf("Herón:     %.6f\n", heron(a, b, c));
    printf("Kahan:     %.6f\n", kahan(a, b, c));

    double s = (a + b + c) / 2;
    printf("en double: %.6f\n", sqrt(s * (s - a) * (s - b) * (s - c)));
}
