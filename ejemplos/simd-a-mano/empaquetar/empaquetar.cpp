#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <immintrin.h>
#include <random>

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

// region: en-fila-con-vectores
// Los mismos datos que en fila, de dieciséis en dieciséis. Cada carril coge la palabra de 32 bits en la que empieza su
// número y la siguiente, y las desplaza lo suyo.
template <int bits>
void desempaqueta_en_fila_con_vectores(const std::uint8_t* v, int n, Entero* sale) {
    alignas(64) Entero empieza[16], sobran[16];
    for (int i = 0; i < 16; ++i) empieza[i] = i * bits / 32, sobran[i] = i * bits % 32;
    const __m512i una = _mm512_load_si512(empieza), otra = _mm512_add_epi32(una, _mm512_set1_epi32(1));
    const __m512i derecha = _mm512_load_si512(sobran), izquierda = _mm512_sub_epi32(_mm512_set1_epi32(32), derecha);
    const __m512i solo_estos = _mm512_set1_epi32((1 << bits) - 1);
    for (int i = 0; i < n; i += 16, v += 2 * bits) {
        const __m512i datos = _mm512_loadu_si512(v);
        const __m512i bajos = _mm512_srlv_epi32(_mm512_permutexvar_epi32(una, datos), derecha);
        const __m512i altos = _mm512_sllv_epi32(_mm512_permutexvar_epi32(otra, datos), izquierda);
        _mm512_storeu_si512(sale + i, _mm512_and_si512(_mm512_or_si512(bajos, altos), solo_estos));
    }
}
// endregion

constexpr int n = 4096;
alignas(64) Entero v[n], vuelve[n], columna[n];
alignas(64) std::uint8_t fila[4 * n + 64];

template <int bits>
void prueba() {
    std::mt19937 azar(bits);
    for (Entero& x : v) x = azar() & ((1u << bits) - 1);
    std::memset(fila, 0, sizeof fila);
    empaqueta_en_fila<bits>(v, n, fila);
    for (int b = 0; b < n; b += 512) empaqueta_en_columna<bits>(v + b, columna + b / 32 * bits);
    std::printf("%4d %9d", bits, n * bits / 8);
    const auto cuesta = [](auto desempaqueta) {
        std::printf("%14.2f", por_vuelta(n, [&] { return desempaqueta(), vuelve[0]; }));
        if (!std::equal(v, v + n, vuelve)) std::abort();
    };
    cuesta([] { desempaqueta_en_fila<bits>(fila, n, vuelve); });
    cuesta([] { desempaqueta_en_fila_con_vectores<bits>(fila, n, vuelve); });
    cuesta([] {
        for (int b = 0; b < n; b += 512) desempaqueta_en_columna<bits>(columna + b / 32 * bits, vuelve + b);
    });
    std::printf("\n");
}

int main() {
    fijar();
    std::printf("ciclos por número    en fila       en fila    en columna\n");
    std::printf("bits     bytes     de 1 en 1   de 16 en 16   de 16 en 16\n");
    prueba<3>();
    prueba<7>();
    prueba<12>();
    prueba<20>();
}
