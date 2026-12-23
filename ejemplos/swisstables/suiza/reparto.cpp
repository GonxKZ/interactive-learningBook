#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>

#include "suiza.hpp"

int main() {
    const std::size_t casillas = std::size_t{1} << 20, grupos = casillas / 16;
    Suiza<> t(casillas);
    std::vector<int> lo_quieren(grupos);
    std::mt19937_64 azar(2026);
    for (std::size_t i = 0; i < casillas / 8 * 7; ++i) {
        const u64 k = azar();
        ++lo_quieren[h1(mezclar(k)) % grupos];
        t.colocar({k, 1});
    }

    double cuadrados = 0;
    for (int n : lo_quieren) cuadrados += double((n - 14) * (n - 14));
    const auto de_mas = std::ranges::count_if(lo_quieren, [](int n) { return n >= 16; });

    long llenos = 0, seguidos = 0;
    auto lleno = [&](std::size_t g) { return t.grupo(g % grupos).iguales_a(vacia) == 0; };
    for (std::size_t g = 0; g < grupos; ++g) {
        llenos += lleno(g);
        seguidos += lleno(g) && lleno(g + 1);
    }

    std::printf("%zu grupos con la tabla a siete octavos\n", grupos);
    std::printf("claves que quieren cada grupo       14 de media, con desviación %.1f\n", std::sqrt(cuadrados / double(grupos)));
    std::printf("los quieren dieciséis claves o más  %4.1f %%\n", 100.0 * double(de_mas) / double(grupos));
    std::printf("están llenos                        %4.1f %%\n", 100.0 * double(llenos) / double(grupos));
    std::printf("y el de detrás de uno lleno         %4.1f %%\n", 100.0 * double(seguidos) / double(llenos));
}
