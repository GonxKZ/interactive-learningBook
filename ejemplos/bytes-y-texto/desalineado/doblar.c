#include <stdint.h>

void doblar(uint32_t *numeros, int cuantos) {
    for (int i = 0; i < cuantos; i++) {
        numeros[i] *= 2;
    }
}
