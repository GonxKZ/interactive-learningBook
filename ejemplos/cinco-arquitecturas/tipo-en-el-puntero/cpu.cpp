#include "pecera.hpp"

int main() {
    Pecera p{10'000};
    const auto todas = p.punteros(p.chispas.data(), p.humos.data(), p.metrallas.data());
    // region: mueve
    for (int paso = 0; paso < 100; ++paso)
        for (const Particula una : todas) una.como_es(Mueve{1.0F / 128});
    // endregion
    p.escribe();
    std::fprintf(stderr, "cada puntero, %zu bytes; una chispa, %zu, y ninguna sabe lo que es\n",
                 sizeof(Particula), sizeof(Chispa));
}
