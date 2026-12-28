// Lo que tarda de verdad en esta máquina. De cada manera, el mejor de cuarenta
// fotogramas, con otras cosas en la caché entre uno y otro.
#include <chrono>
#include <print>

#include "chispas.hpp"

constexpr std::size_t CUANTAS = 400'000;

[[gnu::noinline]] void mueve(std::span<const std::unique_ptr<Chispa>> c) {
    for (const auto& una : c) una->avanza(DT);
}
[[gnu::noinline]] void mueve(std::span<Chispa> c) {
    for (Chispa& una : c) una.Chispa::avanza(DT);
}
[[gnu::noinline]] void mueve(std::span<Justa> c) { avanza(c, DT); }

void cronometra(const char* que, auto& chispas) {
    static std::vector<unsigned char> otras_cosas(std::size_t{64} << 20);
    double mejor = 1e9;
    for (int vez = 0; vez < 40; ++vez) {
        for (std::size_t i = 0; i < otras_cosas.size(); i += 64)
            ++otras_cosas[i];
        const auto antes = std::chrono::steady_clock::now();
        mueve(chispas);
        const std::chrono::duration<double, std::milli> tarda =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, tarda.count());
    }
    std::println("{:<26}{:>6.1f} ms", que, mejor);
}

int main() {
    const std::vector<Nace> nace = nacen(CUANTAS, 1);
    std::vector<std::unique_ptr<Chispa>> objetos;
    std::vector<Justa> justas;
    for (const Nace& n : nace) {
        objetos.push_back(std::make_unique<Chispa>(n));
        justas.push_back({n.x, n.y, n.vx, n.vy, 0});
    }
    std::vector<Chispa> seguidas{nace.begin(), nace.end()};

    cronometra("recién creados, en orden", objetos);
    std::ranges::shuffle(objetos, std::mt19937{7});
    cronometra("tras un rato de batalla", objetos);
    cronometra("objetos seguidos", seguidas);
    cronometra("solo lo que se usa", justas);
}
