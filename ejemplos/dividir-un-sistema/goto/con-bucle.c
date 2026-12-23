#include "contar.h"

// region: bucle
unsigned suma_de_pares(const unsigned *v, unsigned n) {
    unsigned suma = 0;
    for (unsigned i = 0; i != n; i++)
        if (v[i] % 2 == 0) suma += v[i];
    return suma;
}
// endregion
