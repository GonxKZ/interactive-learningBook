// Lo que tarda un fotograma en esta máquina, de cada manera de guardar el
// estado. El mejor de cuarenta, con otras cosas en la caché entre uno y otro.
#include <algorithm>
#include <chrono>
#include <print>

#include "mudar.hpp"

double cronometra(std::mt19937& azar, std::size_t cuantas, auto fotograma) {
    static std::vector<unsigned char> otras_cosas(std::size_t{64} << 20);
    std::vector<std::uint32_t> mudan(cuantas);
    double mejor = 1e9;
    for (int vez = 0; vez < 40; ++vez) {
        for (std::uint32_t& n : mudan) n = std::uint32_t(azar() % FLOTA);
        for (std::size_t i = 0; i < otras_cosas.size(); i += 64)
            ++otras_cosas[i];
        const auto antes = std::chrono::steady_clock::now();
        fotograma(mudan);
        const std::chrono::duration<double, std::milli> tarda =
            std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, tarda.count());
    }
    return mejor;
}

int main() {
    std::println("cambian   enum en la nave     tablas   enum aparte");
    for (const std::size_t parte : {0, 1, 5, 10, 20, 40}) {
        std::mt19937 azar{4};
        Flota f{azar};
        const std::size_t n = parte * 1000;
        const double dentro = cronometra(
            azar, n, [&](auto& mudan) { mide_dentro(f.todas, mudan); });
        const double tablas = cronometra(
            azar, n, [&](auto& mudan) { mide_tablas(f.p, mudan); });
        const double aparte = cronometra(azar, n, [&](auto& mudan) {
            mide_aparte(f.todas, f.estado, mudan);
        });
        std::println("{:>5} %{:>15.2f} ms{:>8.2f} ms{:>11.2f} ms", parte, dentro,
                     tablas, aparte);
    }
}
