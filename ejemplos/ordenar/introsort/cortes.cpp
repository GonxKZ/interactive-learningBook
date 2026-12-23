#include <cstdio>
#include <vector>

#include "entradas.hpp"
#include "introsort.hpp"

int main() {
    std::vector<std::uint32_t> v = ENTRADAS[6].hacer();
    std::uint32_t* trozo = v.data();
    std::ptrdiff_t n = N;
    std::printf("%s\n corte   pivote   a la izquierda   a la derecha\n", ENTRADAS[6].nombre);
    for (int i = 1; i <= 20; ++i) {
        const std::ptrdiff_t k = partir(trozo, n, [](std::uint32_t a, std::uint32_t b) { return a < b; });
        if (i <= 5 || i >= 16) std::printf("%6d %8u %16td %14td\n", i, trozo[0], k, n - k);
        if (i == 6) std::puts("   …");
        if (k < n - k) {
            trozo += k;
            n -= k;
        } else {
            n = k;
        }
    }
}
