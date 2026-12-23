#include "medir.hpp"
#include <algorithm>
#include <cstdint>
#include <cstdio>

// region: suma
constexpr int N = 1024;

[[gnu::noipa]] void llenar(float* a) {
    for (int i = 0; i < N; i++) a[i] = 0.5f;
}
[[gnu::noipa]] void sumar_uno(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] + 1.0f;
}

int main() {
    fijar();
    float entran[N], salen[N];
    llenar(entran);

    std::uint64_t mejor = UINT64_MAX;
    for (int vez = 0; vez < 50; vez++) {
        std::uint64_t antes = ciclos();
        for (int i = 0; i < 100; i++) sumar_uno(salen, entran);
        mejor = std::min(mejor, (ciclos() - antes) / 100);
    }
    // endregion
    // region: imprimir
    auto donde = reinterpret_cast<std::uintptr_t>(salen);
    std::printf("%lu %lu\n", mejor, donde % 32);
    // endregion
}
