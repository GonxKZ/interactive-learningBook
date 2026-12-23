#include "leer.h"
#include <x86intrin.h>

// region: comprobar
long sumar_comprobando(const long *tabla, size_t tam, const size_t *indices, size_t n) {
    long suma = 0;
    for (size_t i = 0; i < n; i++) {
        size_t x = indices[i];
        if (x < tam) suma += tabla[x];
    }
    return suma;
}
// endregion

// region: barrera
long sumar_con_barrera(const long *tabla, size_t tam, const size_t *indices, size_t n) {
    long suma = 0;
    for (size_t i = 0; i < n; i++) {
        size_t x = indices[i];
        if (x < tam) {
            _mm_lfence();       // hasta que no se sepa el resultado del if, de aquí no se pasa
            suma += tabla[x];
        }
    }
    return suma;
}
// endregion

// region: mascara
// Todo unos si x < tam y todo ceros si no. Sale de una resta, sin ningún salto.
static inline size_t mascara(size_t x, size_t tam) {
    size_t m;
    asm("cmp %2, %1\n\tsbb %0, %0" : "=r"(m) : "r"(x), "r"(tam) : "cc");
    return m;
}

long sumar_con_mascara(const long *tabla, size_t tam, const size_t *indices, size_t n) {
    long suma = 0;
    for (size_t i = 0; i < n; i++) {
        size_t x = indices[i];
        if (x < tam) suma += tabla[x & mascara(x, tam)];
    }
    return suma;
}
// endregion
