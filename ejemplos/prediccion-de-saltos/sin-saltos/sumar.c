#include <stdint.h>

long suma_grandes(const uint8_t *v, int n) {
    long suma = 0;
    for (int i = 0; i < n; i++)
        suma += v[i] & -(v[i] >= 128);
    return suma;
}
