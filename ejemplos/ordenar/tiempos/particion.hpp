#pragma once
#include <cstddef>
#include <utility>

// region: con-salto
/** Lomuto con un `if`. */
inline std::ptrdiff_t con_salto(int* v, std::ptrdiff_t n) {
    const int pivote = v[n - 1];
    std::ptrdiff_t menores = 0;
    for (std::ptrdiff_t i = 0; i < n - 1; ++i)
        if (v[i] < pivote) std::swap(v[i], v[menores++]);
    std::swap(v[menores], v[n - 1]);
    return menores;
}
// endregion

// region: sin-salto
/** Cambia siempre, haga falta o no, y solo avanza si era menor. */
inline std::ptrdiff_t sin_salto(int* v, std::ptrdiff_t n) {
    const int pivote = v[n - 1];
    std::ptrdiff_t menores = 0;
    for (std::ptrdiff_t i = 0; i < n - 1; ++i) {
        const int x = v[i];
        v[i] = v[menores];
        v[menores] = x;
        menores += x < pivote;
    }
    std::swap(v[menores], v[n - 1]);
    return menores;
}
// endregion
