#include "contar.h"

// region: goto
unsigned suma_de_pares(const unsigned *v, unsigned n) {
    unsigned suma = 0, i = 0;
    goto mirar;
siguiente:
    i++;
mirar:
    if (i == n) goto fin;
    if (v[i] % 2 != 0) goto siguiente;
    suma += v[i];
    goto siguiente;
fin:
    return suma;
}
// endregion
