#include "medir.hpp"
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <vector>

constexpr int N = 1024;

[[gnu::noipa]] void sumar_uno(float* salen, const float* entran) {
    for (int i = 0; i < N; i++) salen[i] = entran[i] + 1.0f;
}

alignas(64) float a[N + 4], b[N + 4];

// region: mover
int main() {
    fijar();
    std::vector<std::uint64_t> tiempos[2][2];
    for (int vez = 0; vez < 4001; vez++)
        for (int lee : {0, 1})
            for (int escribe : {0, 1}) {
                // Cuatro float son 16 bytes.
                float *entran = a + 4 * lee, *salen = b + 4 * escribe;
                std::uint64_t antes = ciclos();
                for (int i = 0; i < 100; i++) sumar_uno(salen, entran);
                tiempos[lee][escribe].push_back((ciclos() - antes) / 100);
            }
    // endregion
    std::puts("lee en   escribe en   ciclos");
    for (int lee : {0, 1})
        for (int escribe : {0, 1}) {
            auto& suyos = tiempos[lee][escribe];
            std::ranges::sort(suyos);
            std::printf("%6d %12d %8lu\n", 16 * lee, 16 * escribe,
                        suyos[2000]);
        }
}
