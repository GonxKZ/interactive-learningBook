#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>

#include "radix.hpp"

// region: pares
struct Par {
    std::uint32_t clave;
    std::uint32_t valor;
    bool operator==(const Par&) const = default;
};

void ordenar(std::vector<Par>& v) {
    std::vector<Par> otro(v.size());
    for (int bits = 0; bits < 32; bits += 8) {
        repartir<256>(v, otro, [bits](const Par& p) { return p.clave >> bits & 255; });
        v.swap(otro);
    }
}
// endregion

// region: probar
int main() {
    std::mt19937 azar(9);
    for (int vez = 0; vez < 2000; ++vez) {
        // Con pocas claves distintas hay muchos empates, y es ahí donde se nota si es estable.
        const std::uint32_t distintas = 1u << azar() % 32;
        std::vector<Par> v(azar() % 3000);
        for (std::uint32_t i = 0; i < v.size(); ++i) v[i] = {static_cast<std::uint32_t>(azar()) % distintas, i};
        std::vector<Par> bueno = v;
        std::stable_sort(bueno.begin(), bueno.end(), [](const Par& a, const Par& b) { return a.clave < b.clave; });
        ordenar(v);
        if (v != bueno) std::abort();
    }
    std::puts("2000 listas, y todas quedan como con std::stable_sort");
}
// endregion
