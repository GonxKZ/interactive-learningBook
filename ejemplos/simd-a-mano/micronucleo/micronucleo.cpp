#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <immintrin.h>
#include <random>

// region: micronucleo
// c es un trozo del resultado, con 16 * anchos columnas y tantas filas. a y b llegan ya empaquetadas.
template <int filas, int anchos>
void micronucleo(float* c, const float* a, const float* b, int k) {
    __m512 total[filas][anchos]{};
    for (; k > 0; --k, a += filas, b += 16 * anchos) {
        __m512 de_b[anchos];
#pragma GCC unroll 4
        for (int j = 0; j < anchos; ++j) de_b[j] = _mm512_loadu_ps(b + 16 * j);
#pragma GCC unroll 30
        for (int i = 0; i < filas; ++i) {
            const __m512 uno_de_a = _mm512_set1_ps(a[i]);
#pragma GCC unroll 4
            for (int j = 0; j < anchos; ++j) total[i][j] = _mm512_fmadd_ps(uno_de_a, de_b[j], total[i][j]);
        }
    }
    for (int i = 0; i < filas; ++i)
        for (int j = 0; j < anchos; ++j) _mm512_storeu_ps(c + 16 * (anchos * i + j), total[i][j]);
}
// endregion

alignas(64) float a[128 * 32], b[128 * 32], c[32 * 32];

template <int filas, int anchos>
void prueba() {
    constexpr int k = 128;
    const double tarda = por_vuelta(1, [&] { micronucleo<filas, anchos>(c, a, b, k); return c[0]; });
    double peor = 0;
    for (int i = 0; i < filas; ++i)
        for (int j = 0; j < 16 * anchos; ++j) {
            double bien = 0;
            for (int p = 0; p < k; ++p) bien += double(a[p * filas + i]) * b[p * 16 * anchos + j];
            peor = std::max(peor, std::abs(c[16 * anchos * i + j] / bien - 1));
        }
    if (peor > 1e-5) std::abort();
    std::printf("%2d filas por %2d columnas, %2d acumuladores   %5.1f operaciones por ciclo\n", filas, 16 * anchos, filas * anchos, 2.0 * filas * 16 * anchos * k / tarda);
}

int main() {
    fijar();
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& x : a) x = entre(azar);
    for (float& x : b) x = entre(azar);
    prueba<1, 1>();
    prueba<2, 1>();
    prueba<3, 1>();
    prueba<4, 1>();
    prueba<6, 1>();
    prueba<6, 2>();
    prueba<12, 2>();
    prueba<14, 2>();
    prueba<16, 2>();
}
