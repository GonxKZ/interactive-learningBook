#include <bit>
#include <cstdint>

std::uint64_t cuenta_unos(const std::uint64_t* v, int n) {
    std::uint64_t unos = 0;
    for (int i = 0; i < n; ++i)
        unos += std::popcount(v[i]);
    return unos;
}
