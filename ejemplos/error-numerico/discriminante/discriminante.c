#include <math.h>
#include <stdio.h>

int main(void) {
    float a = 1, b = 10001, c = 25005000;         /* (x + 5000)(x + 5001) = 0 */

    float raiz = sqrtf(b * b - 4 * a * c);
    printf("dos redondeos: raíz %g, soluciones %.7g y %.7g\n",
           raiz, 2 * c / (-b - raiz), (-b - raiz) / (2 * a));

    raiz = sqrtf(fmaf(b, b, -4 * a * c));
    printf("con la FMA:    raíz %g, soluciones %.7g y %.7g\n",
           raiz, 2 * c / (-b - raiz), (-b - raiz) / (2 * a));
}
