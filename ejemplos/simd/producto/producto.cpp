#include "medir.hpp"
#include <algorithm>
#include <cstdio>
#include <cstring>
#include <string_view>
#include <random>

using Dieciseis [[gnu::vector_size(64)]] = float;

Dieciseis lee(const float* v) {
    Dieciseis leidos;
    std::memcpy(&leidos, v, sizeof leidos);
    return leidos;
}

// region: junta
float de_uno_en_uno(Dieciseis v) {
    float total = 0;
    for (int carril = 0; carril < 16; ++carril) total += v[carril];
    return total;
}

float por_mitades(Dieciseis v) {
    v += __builtin_shufflevector(v, v, 8, 9, 10, 11, 12, 13, 14, 15, 0, 1, 2, 3, 4, 5, 6, 7);
    v += __builtin_shufflevector(v, v, 4, 5, 6, 7, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3);
    v += __builtin_shufflevector(v, v, 2, 3, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1);
    return v[0] + v[1];
}
// endregion

float sin_vectores(const float* x, const float* y, int n) {
    float total = 0;
    for (int i = 0; i < n; ++i) total += x[i] * y[i];
    return total;
}

// region: producto
template <int acumuladores, float (*junta)(Dieciseis) = por_mitades>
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

int main(int cuantos, char** orden) {
    fijar();
    constexpr int n = 3072;
    alignas(64) static float x[n], y[n];
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& v : x) v = entre(azar);
    for (float& v : y) v = entre(azar);
    if (cuantos > 1 && std::string_view(orden[1]) == "tamanos") {
        for (int parejas : {512, 1024, 2048, 3072}) {
            double suelto = 1e9, mitades = 1e9;
            for (int intento = 0; intento < 100; ++intento) {
                suelto = std::min(suelto, por_vuelta(1, [&] { return producto<2, de_uno_en_uno>(x, y, parejas); }));
                mitades = std::min(mitades, por_vuelta(1, [&] { return producto<2>(x, y, parejas); }));
            }
            std::printf("%4d parejas   %3.0f ciclos juntando de uno en uno   %3.0f por mitades\n", parejas,
                        suelto, mitades);
        }
        return 0;
    }
    const auto fila = [&](const char* titulo, float (*f)(const float*, const float*, int)) {
        const double tarda = por_vuelta(2048, [&] { return f(x, y, 2048); });
        std::printf("%s %5.3f ciclos por pareja   %.3f\n", titulo, tarda, f(x, y, 2048));
    };
    fila("de una en una  ", sin_vectores);
    fila("un acumulador  ", producto<1>);
    fila("dos            ", producto<2>);
    fila("cuatro         ", producto<4>);
    fila("ocho           ", producto<8>);
}
