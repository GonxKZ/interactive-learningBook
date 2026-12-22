#include <stdio.h>

void mostrar(const float *estado, int n) {
    for (int i = 0; i < n; i++)
        printf("%g ", estado[i]);
    puts("");
}
