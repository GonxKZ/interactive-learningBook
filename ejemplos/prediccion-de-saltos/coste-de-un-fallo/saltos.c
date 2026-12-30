#include <stdint.h>

#define N 1000000

// Copia los i en los que el salto se toma. El bit que decide sale de
// tres cuentas entre registros, que dan números que parecen al azar.
int de_un_registro(uint64_t mascara, int *fuera) {
    uint64_t x = 88172645463325252;
    int k = 0;
    for (int i = 0; i < N; i++) {
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        if (x & mascara)
            fuera[k++] = i;
    }
    return k;
}

// Aquí el bit que decide hay que leerlo de la memoria.
int de_la_memoria(uint64_t mascara, const uint8_t *v, int *fuera) {
    int k = 0;
    for (int i = 0; i < N; i++)
        if (v[i] & mascara)
            fuera[k++] = i;
    return k;
}
