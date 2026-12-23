#include "medir.hpp"
#include <cstdio>
#include <cstring>
#include <random>

using Dieciseis [[gnu::vector_size(64)]] = float;

Dieciseis lee(const float* v) {
    Dieciseis leidos;
    std::memcpy(&leidos, v, sizeof leidos);
    return leidos;
}

float junta(Dieciseis v) {
    float total = 0;
    for (int carril = 0; carril < 16; ++carril) total += v[carril];
    return total;
}

float de_uno_en_uno(const float* x, const float* y, int n) {
    float total = 0;
    for (int i = 0; i < n; ++i) total += x[i] * y[i];
    return total;
}

// region: producto
template <int acumuladores>
float producto(const float* x, const float* y, int n) {
    Dieciseis totales[acumuladores]{};
    int i = 0;
    for (; i + 16 * acumuladores <= n; i += 16 * acumuladores)
        for (int a = 0; a < acumuladores; ++a)
            totales[a] += lee(x + i + 16 * a) * lee(y + i + 16 * a);
    float total = 0;
    for (Dieciseis t : totales) total += junta(t);
    for (; i < n; ++i) total += x[i] * y[i];
    return total;
}
// endregion

int main() {
    fijar();
    constexpr int n = 2048;
    alignas(64) static float x[n], y[n];
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& v : x) v = entre(azar);
    for (float& v : y) v = entre(azar);
    const auto fila = [&](const char* titulo, float (*f)(const float*, const float*, int)) {
        const double tarda = por_vuelta(n, [&] { return f(x, y, n); });
        std::printf("%s %5.3f ciclos por pareja   %.3f\n", titulo, tarda, f(x, y, n));
    };
    fila("de una en una  ", de_uno_en_uno);
    fila("un acumulador  ", producto<1>);
    fila("dos            ", producto<2>);
    fila("cuatro         ", producto<4>);
    fila("ocho           ", producto<8>);
}
