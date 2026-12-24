#include <cstdio>
#include <random>

#include "bits.hpp"

int main() {
    std::mt19937_64 azar(1989);
    constexpr std::size_t palabras = 1 << 14;
    std::puts("uno de cada      unos   de más   mal");
    for (int cada : {1, 2, 10, 1000, 100'000}) {
        std::vector<std::uint64_t> p(palabras);
        std::vector<std::size_t> donde;
        for (std::size_t i = 0; i < palabras * 64; ++i)
            if (azar() % static_cast<unsigned>(cada) == 0) {
                p[i / 64] |= std::uint64_t{1} << i % 64;
                donde.push_back(i);
            }
        const Bits bits(p);
        int mal = 0;
        std::size_t van = 0;
        for (std::size_t i = 0; i < palabras * 64; ++i) {
            mal += bits.rango(i) != van;
            van += p[i / 64] >> i % 64 & 1;
        }
        for (std::size_t k = 0; k < donde.size(); ++k)
            mal += bits.seleccion(k) != donde[k];
        const int tanto = static_cast<int>(1000 * bits.de_mas() + 0.5);
        std::printf("%11d %9zu   %d,%d %% %5d\n", cada, bits.unos,
                    tanto / 10, tanto % 10, mal);
    }
}
