#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

#include "medir.hpp"

using u64 = std::uint64_t;

// region: medir
// Cada cuenta usa el resultado de la anterior, así que no se pueden solapar.
template <class Cuenta>
double por_cuenta(const std::vector<u64>& claves, Cuenta casilla) {
    u64 i = 0;
    const u64 antes = ciclos();
    for (u64 k : claves) i = casilla(k ^ i);
    const u64 despues = ciclos();
    usar(i);
    return double(despues - antes) / double(claves.size());
}
// endregion

int main(int, char** argv) {
    fijar();
    std::mt19937_64 azar(2026);
    std::vector<u64> claves(4096);
    for (u64& k : claves) k = azar();

    // region: formas
    // Las casillas llegan al ejecutar, como en una tabla que crece.
    const u64 primo = std::strtoull(argv[1], nullptr, 10);
    const u64 mascara = std::strtoull(argv[2], nullptr, 10) - 1;
    const unsigned bits = static_cast<unsigned>(std::strtoul(argv[3], nullptr, 10));

    for (int tanda = 0; tanda < 40; ++tanda) {
        std::printf("nada %.2f\n", por_cuenta(claves, [](u64 k) { return k; }));
        std::printf("máscara %.2f\n", por_cuenta(claves, [=](u64 k) { return k & mascara; }));
        std::printf("producto %.2f\n", por_cuenta(claves, [=](u64 k) { return k * 0xb7d3'5a1e'9c46'f02bu >> (64 - bits); }));
        std::printf("división %.2f\n", por_cuenta(claves, [=](u64 k) { return k % primo; }));
    }
    // endregion
}
