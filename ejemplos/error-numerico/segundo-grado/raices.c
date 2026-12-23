#include <math.h>
#include <stdio.h>

int main(void) {
    float a = 1, b = 10000, c = 1;                /* x² + 10000x + 1 = 0 */
    float raiz = sqrtf(b * b - 4 * a * c);
    float directa = (-b + raiz) / (2 * a);
    float reescrita = 2 * c / (-b - raiz);
    printf("directa:   %.9g\n", directa);
    printf("reescrita: %.9g\n", reescrita);

    double fina = sqrt(1e8 - 4);
    printf("en double: %.9g\n", 2 / (-10000 - fina));
}
