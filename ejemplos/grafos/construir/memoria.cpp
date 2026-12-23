#include <malloc.h>

#include <cstdio>
#include <random>

#include "construir.hpp"

double mebibytes() { return static_cast<double>(mallinfo2().uordblks + mallinfo2().hblkhd) / (1 << 20); }

int main() {
    constexpr std::uint32_t N = 1 << 22;
    constexpr std::size_t M = std::size_t{4} * N;
    std::mt19937 azar(3);
    std::vector<Arista> aristas(M);
    for (Arista& una : aristas) una = {static_cast<std::uint32_t>(azar() % N), static_cast<std::uint32_t>(azar() % N)};

    std::printf("%u vértices y %zu aristas\n", N, M);
    std::printf("matriz, un bit por pareja  %10.0f MiB\n", 1.0 * N * N / 8 / (1 << 20));
    double antes = mebibytes();
    {
        std::vector<std::vector<std::uint32_t>> listas(N);
        for (const Arista& una : aristas) listas[una.de].push_back(una.a);
        std::printf("un vector por vértice      %10.0f MiB\n", mebibytes() - antes);
    }
    antes = mebibytes();
    const Grafo g = construir(N, aristas);
    std::printf("dos arrays                 %10.0f MiB\n", mebibytes() - antes);
}
