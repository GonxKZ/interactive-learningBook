#pragma once
#include "medir.hpp"
#include <cstdint>

constexpr int N = 1024;
alignas(64) inline float entran[N], salen[N];

// region: medir
[[gnu::noipa]] void sumar_uno(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] + 1.0f;
}

// Ciclos por llamada, en una tanda de mil llamadas.
double medir() {
    std::uint64_t antes = ciclos();
    for (int i = 0; i < 1000; i++) sumar_uno(salen, entran);
    return (ciclos() - antes) / 1000.0;
}
// endregion
