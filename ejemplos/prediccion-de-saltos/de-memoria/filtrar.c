#include <stdint.h>

int filtrar(const uint8_t *v, int n, uint8_t *fuera) {
    int k = 0;
    for (int i = 0; i < n; i++)
        if (v[i] >= 128)
            fuera[k++] = v[i];
    return k;
}
