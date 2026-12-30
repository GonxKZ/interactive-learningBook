#pragma once
#include <cstddef>
#include <utility>

struct Cuentas {
    long comparaciones = 0, intercambios = 0;
};

// region: lomuto
/** Deja delante los que son menores que el pivote, que es el último, y dice dónde ha quedado él. */
inline std::ptrdiff_t lomuto(int* v, std::ptrdiff_t n, Cuentas& c) {
    const int pivote = v[n - 1];
    std::ptrdiff_t menores = 0;
    for (std::ptrdiff_t i = 0; i < n - 1; ++i) {
        ++c.comparaciones;
        if (v[i] < pivote) {
            std::swap(v[i], v[menores++]);
            ++c.intercambios;
        }
    }
    std::swap(v[menores], v[n - 1]);
    ++c.intercambios;
    return menores;
}
// endregion

// region: hoare
/** Dos dedos que se acercan desde los extremos. Cada intercambio pone dos en su lado. */
inline std::ptrdiff_t hoare(int* v, std::ptrdiff_t n, Cuentas& c) {
    const int pivote = v[(n - 1) / 2];
    std::ptrdiff_t i = -1, j = n;
    while (true) {
        do ++i;
        while (++c.comparaciones, v[i] < pivote);
        do --j;
        while (++c.comparaciones, pivote < v[j]);
        if (i >= j) return j + 1;
        std::swap(v[i], v[j]);
        ++c.intercambios;
    }
}
// endregion
