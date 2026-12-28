#include "medir.hpp"
#include <cstdio>
#include <random>

// region: suma
template <int carriles, int acumuladores>
[[gnu::noinline]] float suma(const float* v, int n) {
    float total = 0;
#pragma clang loop vectorize_width(carriles) interleave_count(acumuladores) unroll(disable)
    for (int i = 0; i < n; ++i) total += v[i];
    return total;
}
// endregion

constexpr int n = 4096;
alignas(64) static float v[n];

template <int carriles, int... acumuladores>
void fila() {
    std::printf("%2d carriles ", carriles);
    (std::printf("%8.2f", por_vuelta(n, [] { return suma<carriles, acumuladores>(v, n); })), ...);
    std::puts("");
}

int main() {
    fijar();
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& x : v) x = entre(azar);
    std::puts("acumuladores       1       2       4       8      16");
    fila<4, 1, 2, 4, 8, 16>();
    fila<8, 1, 2, 4, 8, 16>();
    fila<16, 1, 2, 4, 8, 16>();
}
