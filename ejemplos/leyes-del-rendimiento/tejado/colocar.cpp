#include "bucle.hpp"
#include "medir.hpp"
#include <algorithm>
#include <cstdio>
#include <immintrin.h>
#include <vector>

using V = Vector<8>;

V lee(const float* donde) {
    V v;
    std::memcpy(&v, donde, sizeof v);
    return v;
}

// region: bucles
[[gnu::noipa]] float escalar(const float* a, const float* b, long n) {
    V suma[8] = {};
    for (long i = 0; i < n; i += 64)
#pragma GCC unroll 8
        for (int j = 0; j < 8; j++)
            suma[j] += lee(a + i + 8 * j) * lee(b + i + 8 * j);
    return suma[0][0] + suma[7][0];
}

[[gnu::noipa]] void triada(float* a, const float* b, const float* c,
                           long n) {
    for (long i = 0; i < n; i += 8)
        _mm256_store_ps(a + i, lee(b + i) + 3.0f * lee(c + i));
}

// La misma, pero escribe en la memoria sin pasar por la caché.
[[gnu::noipa]] void directa(float* a, const float* b, const float* c,
                            long n) {
    for (long i = 0; i < n; i += 8)
        _mm256_stream_ps(a + i, lee(b + i) + 3.0f * lee(c + i));
    _mm_sfence();
}
// endregion

int main() {
    fijar();
    const long todo = 1 << 25, trozo = 1 << 18;
    float* datos[3];
    for (float*& d : datos) {
        d = static_cast<float*>(std::aligned_alloc(64, 4 * todo));
        std::fill_n(d, todo, 1.0f);
    }
    auto [a, b, c] = datos;

    auto mejor = [&](double cuentas, auto hacer) {
        double minimo = 1e18;
        for (long pasada = 0; pasada < 6000; pasada++) {
            long aqui = pasada * trozo % todo;
            auto antes = ciclos();
            hacer(aqui);
            minimo = std::min(minimo, double(ciclos() - antes));
        }
        return cuentas * trozo / minimo;
    };
    // region: colocar
    // Lo más que lee: el bucle de antes, con dos cuentas cada 4 bytes.
    const double lee_por_ciclo =
        2 * mejor(2, [&](long i) { usar(bucle<V, 1>(a + i, trozo)); });
    std::printf("un núcleo lee %.1f bytes por ciclo\n\n", lee_por_ciclo);
    std::printf("%-17s %7s %5s %6s %7s\n", "", "cuentas", "lee", "techo",
                "medido");
    auto fila = [&](const char* nombre, int cuentas, int bytes,
                    auto hacer) {
        double techo = std::min(32.0, lee_por_ciclo * cuentas / bytes);
        std::printf("%-17s %7d %5d %6.1f %7.1f\n", nombre, cuentas, bytes,
                    techo, mejor(cuentas, hacer));
    };
    fila("producto escalar", 2, 8,
         [&](long i) { usar(escalar(a + i, b + i, trozo)); });
    fila("triada", 2, 12,
         [&](long i) { triada(a + i, b + i, c + i, trozo); });
    fila("triada directa", 2, 8,
         [&](long i) { directa(a + i, b + i, c + i, trozo); });
    fila("grado 16", 32, 4,
         [&](long i) { usar(bucle<V, 16>(a + i, trozo)); });
    // endregion
}
