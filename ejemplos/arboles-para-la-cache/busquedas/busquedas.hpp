#pragma once
#include <algorithm>
#include <bit>
#include <climits>
#include <cstddef>
#include <immintrin.h>

// Todas reciben n claves en t y devuelven la primera que no es menor que x, que tiene que existir.

// region: con-saltos
inline int con_saltos(const int* t, std::size_t n, int x) { return *std::lower_bound(t, t + n, x); }
// endregion

// region: sin-saltos
inline int sin_saltos(const int* t, std::size_t n, int x) {
    const int* base = t;
    while (n > 1) {
        const std::size_t mitad = n / 2;
        base += (base[mitad - 1] < x) * mitad;
        n -= mitad;
    }
    return *base;
}
// endregion

// region: pidiendo-las-dos
// Antes de comparar pide las dos claves entre las que se elegirá la siguiente.
inline int sin_saltos_pidiendo(const int* t, std::size_t n, int x) {
    const int* base = t;
    while (n > 1) {
        const std::size_t mitad = n / 2;
        n -= mitad;
        __builtin_prefetch(&base[n / 2 - 1]);
        __builtin_prefetch(&base[mitad + n / 2 - 1]);
        base += (base[mitad - 1] < x) * mitad;
    }
    return *base;
}
// endregion

// region: eytzinger
// Las claves están en t[1] … t[n], colocadas por pisos.
inline int eytzinger(const int* t, std::size_t n, int x) {
    std::size_t k = 1;
    while (k <= n) k = 2 * k + (t[k] < x);
    return t[k >> (std::countr_one(k) + 1)];
}
// endregion

// region: eytzinger-pidiendo
// Lo mismo, y en cada piso pide la línea donde empiezan los descendientes que hay más abajo. Con 16, cuatro pisos.
template <std::size_t LEJOS>
int eytzinger_pidiendo(const int* t, std::size_t n, int x) {
    std::size_t k = 1;
    while (k <= n) {
        __builtin_prefetch(t + k * LEJOS);
        k = 2 * k + (t[k] < x);
    }
    return t[k >> (std::countr_one(k) + 1)];
}
// endregion

// region: s-arbol
inline int s_arbol(const int* t, std::size_t n, int x) {
    const __m512i dieciseis_veces = _mm512_set1_epi32(x);
    int mejor = INT_MAX;
    for (std::size_t nodo = 0; nodo * 16 < n;) {
        const int* claves = &t[nodo * 16];
        const auto i = std::size_t(std::popcount(_mm512_cmplt_epi32_mask(_mm512_load_si512(claves), dieciseis_veces)));
        if (i < 16) mejor = claves[i];
        nodo = nodo * 17 + i + 1;
    }
    return mejor;
}
// endregion
