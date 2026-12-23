#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <immintrin.h>
#include <random>
#include <vector>

using Entero = std::uint32_t;

// region: en-fila
// Los números van uno detrás de otro, sin huecos. El número i empieza en el bit i * bits.
template <int bits>
void empaqueta_en_fila(const Entero* v, int n, std::uint8_t* sale) {
    for (int i = 0; i < n; ++i) {
        std::uint64_t ocho;
        std::memcpy(&ocho, sale + i * bits / 8, 8);
        ocho |= std::uint64_t{v[i]} << i * bits % 8;
        std::memcpy(sale + i * bits / 8, &ocho, 8);
    }
}

template <int bits>
void desempaqueta_en_fila(const std::uint8_t* v, int n, Entero* sale) {
    for (int i = 0; i < n; ++i) {
        std::uint64_t ocho;
        std::memcpy(&ocho, v + i * bits / 8, 8);
        sale[i] = ocho >> i * bits % 8 & ((1u << bits) - 1);
    }
}
// endregion

// region: en-columna
// Bloques de 512 números. Cada carril lleva 32, uno encima de otro, y todos se desplazan lo mismo.
template <int bits>
void empaqueta_en_columna(const Entero* v, Entero* sale) {
    std::memset(sale, 0, 64 * bits);
    for (int i = 0; i < 512; ++i) {
        const int desde = i / 16 * bits, carril = i % 16;
        sale[desde / 32 * 16 + carril] |= v[i] << desde % 32;
        if (desde % 32 + bits > 32) sale[desde / 32 * 16 + 16 + carril] |= v[i] >> (32 - desde % 32);
    }
}

template <int bits>
void desempaqueta_en_columna(const Entero* v, Entero* sale) {
    const __m512i solo_estos = _mm512_set1_epi32((1 << bits) - 1);
#pragma GCC unroll 32
    for (int fila = 0; fila < 32; ++fila) {
        const int desde = fila * bits, corre = desde % 32;
        const Entero* aqui = v + desde / 32 * 16;
        __m512i x = _mm512_srli_epi32(_mm512_loadu_si512(aqui), corre);
        if (corre + bits > 32) x = _mm512_or_si512(x, _mm512_slli_epi32(_mm512_loadu_si512(aqui + 16), 32 - corre));
        _mm512_storeu_si512(sale + 16 * fila, _mm512_and_si512(x, solo_estos));
    }
}
// endregion

template <int bits>
void prueba() {
    constexpr int n = 4096;
    std::mt19937 azar(bits);
    std::vector<Entero> v(n), vuelve(n);
    for (Entero& x : v) x = azar() & ((1u << bits) - 1);
    std::vector<std::uint8_t> fila(n * bits / 8 + 8);
    std::vector<Entero> columna(n / 32 * bits);
    empaqueta_en_fila<bits>(v.data(), n, fila.data());
    const double una = por_vuelta(n, [&] { return desempaqueta_en_fila<bits>(fila.data(), n, vuelve.data()), vuelve[0]; });
    if (vuelve != v) std::abort();
    for (int b = 0; b < n; b += 512) empaqueta_en_columna<bits>(v.data() + b, columna.data() + b / 32 * bits);
    const double dieciseis = por_vuelta(n, [&] {
        for (int b = 0; b < n; b += 512) desempaqueta_en_columna<bits>(columna.data() + b / 32 * bits, vuelve.data() + b);
        return vuelve[0];
    });
    if (vuelve != v) std::abort();
    std::printf("%2d bits   %5d bytes en vez de %d   %.2f ciclos por número en fila   %.3f en columna\n", bits, n * bits / 8, n * 4, una, dieciseis);
}

int main() {
    fijar();
    prueba<3>();
    prueba<7>();
    prueba<12>();
    prueba<20>();
}
