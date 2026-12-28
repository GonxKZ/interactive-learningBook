#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <vector>

#include "entradas.hpp"

int main() {
    std::puts("comparaciones por elemento  std::sort  std::stable_sort");
    for (const auto& [nombre, hacer] : ENTRADAS) {
        long veces = 0;
        const auto menor = [&](std::uint32_t a, std::uint32_t b) { return ++veces, a < b; };
        std::vector<std::uint32_t> v = hacer();
        std::sort(v.begin(), v.end(), menor);
        const long rapida = veces;
        veces = 0;
        v = hacer();
        std::stable_sort(v.begin(), v.end(), menor);
        std::printf("%s %12.2f %17.2f\n", en_columna(nombre).c_str(), 1.0 * rapida / N, 1.0 * veces / N);
    }
}
