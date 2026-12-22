#include <stdint.h>

#define N 1000000

// Suma lo que toca a cada uno al repartir un millón entre v[i] personas,
// contando solo los grupos de menos de `tope`.
uint64_t con_salto(const uint32_t *v, uint32_t tope) {
    uint64_t suma = 0;
    for (int i = 0; i < N; i++)
        if (v[i] < tope)
            suma += 1000000 / v[i];
    return suma;
}

// Divide siempre y borra lo que sobra: -(1) es todo unos y -(0), todo ceros.
uint64_t sin_salto(const uint32_t *v, uint32_t tope) {
    uint64_t suma = 0;
    for (int i = 0; i < N; i++)
        suma += (1000000 / v[i]) & -(uint32_t)(v[i] < tope);
    return suma;
}
