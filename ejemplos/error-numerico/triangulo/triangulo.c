#include <math.h>
#include <stdio.h>

float heron(float a, float b, float c) {
    float s = (a + b + c) / 2;
    return sqrtf(s * (s - a) * (s - b) * (s - c));
}

/* a es el lado más largo y c el más corto. Los paréntesis no sobran. */
float kahan(float a, float b, float c) {
    return sqrtf((a + (b + c)) * (c - (a - b)) * (c + (a - b)) * (a + (b - c))) / 4;
}

int main(void) {
    float a = 100000, b = 99999.98f, c = 0.03f;
    printf("Herón:     %.6f\n", heron(a, b, c));
    printf("Kahan:     %.6f\n", kahan(a, b, c));

    double x = a, y = b, z = c, s = (x + y + z) / 2;
    printf("en double: %.6f\n", sqrt(s * (s - x) * (s - y) * (s - z)));
}
