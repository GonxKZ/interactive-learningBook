#include "medir.hpp"
#include <cstdio>

// region: clones
[[gnu::target_clones("arch=x86-64-v4", "arch=x86-64-v3", "default")]]
void suma_escalada(float* __restrict__ y, const float* __restrict__ x, float a, int n) {
    for (int i = 0; i < n; ++i) y[i] += a * x[i];
}
// endregion

// region: a-mano
void escalar(float* __restrict__ y, const float* __restrict__ x, float a, int n) {
    for (int i = 0; i < n; ++i) y[i] += a * x[i];
}

[[gnu::target("arch=x86-64-v4")]]
void con_avx512(float* __restrict__ y, const float* __restrict__ x, float a, int n) {
    for (int i = 0; i < n; ++i) y[i] += a * x[i];
}

using Escalada = void(float* __restrict__, const float* __restrict__, float, int);

Escalada* elige() { return __builtin_cpu_supports("x86-64-v4") ? con_avx512 : escalar; }
// endregion

int main() {
    fijar();
    constexpr int n = 4096;
    alignas(64) static float x[n], y[n];
    for (int i = 0; i < n; ++i) x[i] = i;
    Escalada* const elegida = elige();
    const auto fila = [](const char* t, double tarda) { std::printf("%-34s %5.2f ciclos por número\n", t, tarda); };
    fila("sin elegir", por_vuelta(n, [&] { return escalar(y, x, 0.5f, n), y[0]; }));
    fila("target_clones", por_vuelta(n, [&] { return suma_escalada(y, x, 0.5f, n), y[0]; }));
    fila("elegida a mano", por_vuelta(n, [&] { return elegida(y, x, 0.5f, n), y[0]; }));
    fila("eligiendo en cada número", por_vuelta(n, [&] {
             for (int i = 0; i < n; ++i) elige()(y + i, x + i, 0.5f, 1);
             return y[0];
         }));
    fila("target_clones, de uno en uno", por_vuelta(n, [&] {
             for (int i = 0; i < n; ++i) suma_escalada(y + i, x + i, 0.5f, 1);
             return y[0];
         }));
}
