#include <math.h>
#include <stddef.h>
#include <stdio.h>

// region: ordena
typedef bool antes_fn(double a, double b, void *contexto);

void ordena(double *v, size_t n, antes_fn *antes, void *contexto) {
    for (size_t i = 1; i < n; i++) {
        double x = v[i];
        size_t j = i;
        while (j > 0 && antes(x, v[j - 1], contexto)) {
            v[j] = v[j - 1];
            j--;
        }
        v[j] = x;
    }
}
// endregion

// region: uso
bool mas_cerca(double a, double b, void *contexto) {
    double centro = *(double *)contexto;
    return fabs(a - centro) < fabs(b - centro);
}

int main(void) {
    double v[] = {9, 1, 4, 7, 2};
    double centro = 5;
    ordena(v, 5, mas_cerca, &centro);
    for (size_t i = 0; i < 5; i++) printf("%g ", v[i]);
    puts("");
}
// endregion
