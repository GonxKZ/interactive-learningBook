#include <stdint.h>

long suma_grandes(const uint8_t *v, int n) {
    long suma = 0;
    for (int i = 0; i < n; i++)
        if (v[i] >= 128)
            suma += v[i];
    return suma;
}
