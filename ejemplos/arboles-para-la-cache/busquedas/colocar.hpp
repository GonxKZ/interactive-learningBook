#pragma once
#include <climits>
#include <cstddef>
#include <cstdlib>
#include <memory>

struct Soltar {
    void operator()(int* p) const { std::free(p); }
};
using Casillas = std::unique_ptr<int[], Soltar>;

// Sitio para n enteros, que empieza al principio de una línea de caché.
inline Casillas pedir(std::size_t n) {
    return Casillas(static_cast<int*>(std::aligned_alloc(64, (n * sizeof(int) + 63) / 64 * 64)));
}

// Las n claves de `a`, colocadas en t[1] … t[n] como en `eytzinger/eytzinger.hpp`.
inline std::size_t por_pisos(const int* a, int* t, std::size_t n, std::size_t i = 0, std::size_t k = 1) {
    if (k > n) return i;
    i = por_pisos(a, t, n, i, 2 * k);
    t[k] = a[i++];
    return por_pisos(a, t, n, i, 2 * k + 1);
}

// Las mismas, en nodos de 16, como en `s-arbol/s-arbol.hpp`.
inline std::size_t por_nodos(const int* a, int* t, std::size_t n, std::size_t i = 0, std::size_t nodo = 0) {
    if (nodo * 16 >= n) return i;
    for (std::size_t j = 0; j < 16; ++j) {
        i = por_nodos(a, t, n, i, nodo * 17 + j + 1);
        t[nodo * 16 + j] = i < n ? a[i++] : INT_MAX;
    }
    return por_nodos(a, t, n, i, nodo * 17 + 17);
}
