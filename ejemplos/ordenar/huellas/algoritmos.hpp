#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <vector>

#include "espia.hpp"

/** Todos ordenan los n enteros que empiezan en `v`. Los que necesitan otro array usan los n de detrás. */
inline void rapida(Espia v, std::ptrdiff_t n) { std::sort(v, v + n); }

inline void monticulo(Espia v, std::ptrdiff_t n) {
    std::make_heap(v, v + n);
    std::sort_heap(v, v + n);
}

inline void mezcla(Espia v, std::ptrdiff_t n) {
    Espia de = v, a = v + n;
    for (std::ptrdiff_t largo = 1; largo < n; largo *= 2) {
        for (std::ptrdiff_t i = 0; i < n; i += 2 * largo)
            std::merge(de + i, de + i + largo, de + i + largo, de + i + 2 * largo, a + i);
        std::swap(de, a);
    }
}

inline void por_bytes(Espia v, std::ptrdiff_t n) {
    Espia de = v, a = v + n;
    for (int bits = 0; bits < 32; bits += 8) {
        std::array<std::ptrdiff_t, 257> donde{};
        for (std::ptrdiff_t i = 0; i < n; ++i) ++donde[(de[i] >> bits & 255) + 1];
        for (int b = 0; b < 256; ++b) donde[b + 1] += donde[b];
        for (std::ptrdiff_t i = 0; i < n; ++i) {
            const int x = de[i];
            a[donde[x >> bits & 255]++] = x;
        }
        std::swap(de, a);
    }
}
