#include "bucle.hpp"
#include "medir.hpp"
#include <algorithm>
#include <cstdio>
#include <vector>

// Con 16 vueltas por dato, la memoria no estorba: el techo es de cálculo.
template <class V>
double techo(const std::vector<float>& datos) {
    double mejor = 1e18;
    for (int pasada = 0; pasada < 4000; pasada++) {
        auto antes = ciclos();
        usar(bucle<V, 16>(datos.data(), datos.size()));
        mejor = std::min(mejor, double(ciclos() - antes));
    }
    return 32.0 * datos.size() / mejor;
}

int main() {
    fijar();
    const std::vector<float> datos(6144, 1.0f);
    std::printf("de uno en uno %5.1f\n", techo<float>(datos));
    std::printf("de 4 en 4     %5.1f\n", techo<Vector<4>>(datos));
    std::printf("de 8 en 8     %5.1f\n", techo<Vector<8>>(datos));
    std::printf("de 16 en 16   %5.1f\n", techo<Vector<16>>(datos));
}
