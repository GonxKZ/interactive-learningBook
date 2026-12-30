#include <cstdio>
#include <random>

#include "bits.hpp"
#include "reloj.hpp"

int main() {
    std::mt19937_64 azar(1996);
    std::puts("                     ciclos");
    std::puts("       bits   contando desde 0   rango   selección");
    for (int doble : {15, 18, 21, 24, 27, 30}) {
        const std::size_t bits = std::size_t{1} << doble;
        std::vector<std::uint64_t> p(bits / 64);
        for (auto& palabra : p) palabra = azar();
        const Bits vector(p);
        constexpr std::size_t veces = 10'000;
        std::vector<std::size_t> donde(veces), cuales(veces);
        volatile std::size_t sale = 0;
        double rango = 1e18, seleccion = 1e18;
        for (int otra = 0; otra < 40; ++otra) {
            for (auto& i : donde) i = azar() % bits;
            for (auto& k : cuales) k = azar() % vector.unos;
            rango = std::min(rango, ciclos(1, [&] {
                std::size_t van = 0;
                for (auto i : donde) van += vector.rango(i);
                sale = van;
            }));
            seleccion = std::min(seleccion, ciclos(1, [&] {
                std::size_t van = 0;
                for (auto k : cuales) van += vector.seleccion(k);
                sale = van;
            }));
        }
        // De media hay que contar la mitad.
        const double contando = ciclos(10, [&] {
            std::size_t van = 0;
            for (std::size_t i = 0; i < bits / 128; ++i)
                van += std::popcount(p[i]);
            sale = van;
        });
        std::printf("%11zu   %16.0f %7.0f %11.0f\n", bits, contando,
                    rango / veces, seleccion / veces);
    }
}
