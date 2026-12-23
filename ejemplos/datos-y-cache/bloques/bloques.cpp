#include <bit>
#include <cstdint>
#include <cstdlib>
#include <print>

constexpr float DT = 1.0f / 128;

// region: bloques
constexpr std::size_t K = 16;
struct Bloque { float x[K], y[K], vx[K], vy[K]; };

// `n` es un múltiplo de 16. Si no, sobra sitio en el último bloque.
[[gnu::noinline]] void mueve(Bloque *bloques, std::size_t n) {
    for (std::size_t b = 0; b < n / K; b += 1) {
        Bloque &p = bloques[b];
        for (std::size_t i = 0; i < K; i += 1) p.x[i] += p.vx[i] * DT;
        for (std::size_t i = 0; i < K; i += 1) p.y[i] += p.vy[i] * DT;
    }
}
// endregion

float al_azar() { // los mismos números que en mover.cpp
    static std::uint32_t estado = 2026;
    estado = estado * 1'664'525u + 1'013'904'223u;
    return static_cast<float>(estado >> 8) / (1 << 24);
}

int main() {
    constexpr std::size_t n = 262'144;
    void *sitio = std::aligned_alloc(64, n / K * sizeof(Bloque));
    auto *bloques = static_cast<Bloque *>(sitio);
    // region: coger
    for (std::size_t i = 0; i < n; i += 1) {
        Bloque &p = bloques[i / K];
        p.x[i % K] = al_azar(), p.y[i % K] = al_azar();
        p.vx[i % K] = al_azar(), p.vy[i % K] = al_azar();
    }
    // endregion
    for (int paso = 0; paso < 10; paso += 1) mueve(bloques, n);
    std::uint64_t resumen = 14'695'981'039'346'656'037u;
    auto mete = [&](float f) {
        resumen ^= std::bit_cast<std::uint32_t>(f);
        resumen *= 1'099'511'628'211u;
    };
    for (std::size_t i = 0; i < n; i += 1)
        mete(bloques[i / K].x[i % K]), mete(bloques[i / K].y[i % K]);
    std::println("bloques   {:016x}", resumen);
}
