#pragma once
#include <algorithm>
#include <cstddef>

#include "particion.hpp"

// region: quicksort
/** El mismo quicksort para las dos particiones. Deja los trozos de 16 o menos sin tocar. */
template <std::ptrdiff_t (*partir)(int*, std::ptrdiff_t)>
void trocear(int* v, std::ptrdiff_t n) {
    while (n > 16) {
        int &a = v[0], &b = v[n / 2], &c = v[n - 1];
        if (b < a) std::swap(a, b);
        if (c < a) std::swap(a, c);
        if (b < c) std::swap(b, c);
        const std::ptrdiff_t k = partir(v, n);
        trocear<partir>(v + k + 1, n - k - 1);
        n = k;
    }
}

template <std::ptrdiff_t (*partir)(int*, std::ptrdiff_t)>
void quicksort(int* v, std::ptrdiff_t n) {
    trocear<partir>(v, n);
    for (std::ptrdiff_t i = 1; i < n; ++i) {
        const int x = v[i];
        std::ptrdiff_t j = i;
        for (; j > 0 && x < v[j - 1]; --j) v[j] = v[j - 1];
        v[j] = x;
    }
}
// endregion
