// Cuántos píxeles se sombrean para pintar triángulos cada vez más pequeños.
#include <array>
#include <cmath>
#include <print>
#include <set>

#include "triangulo.hpp"

int main() {
    std::println("lado del triángulo   píxeles pintados   sombreados   por cada uno");
    for (const double tamano : {32.0, 16.0, 8.0, 4.0, 2.0, 1.0}) {
        // Un cuadrado de 256 píxeles, algo girado y cubierto de triángulos.
        const int cuantos = static_cast<int>(256 / tamano);
        const auto en = [&](int i, int j) {
            const double x = i * tamano, y = j * tamano;
            return Vertice{static_cast<int>(std::lround((100.3 + 0.96 * x - 0.28 * y) * UNO)),
                           static_cast<int>(std::lround((20.7 + 0.28 * x + 0.96 * y) * UNO)), 0};
        };
        long pintados = 0, sombreados = 0;
        const auto uno = [&](const Vertice& a, const Vertice& b, const Vertice& c) {
            // region: cuadros
            std::set<std::array<int, 2>> cuadros;  // de 2 por 2 píxeles
            recorre(a, b, c, [&](int x, int y, std::int64_t) {
                ++pintados;
                cuadros.insert({x / 2, y / 2});
            });
            sombreados += 4 * static_cast<long>(cuadros.size());
            // endregion
        };
        for (int j = 0; j < cuantos; ++j)
            for (int i = 0; i < cuantos; ++i) {
                uno(en(i, j), en(i + 1, j), en(i, j + 1));
                uno(en(i + 1, j), en(i + 1, j + 1), en(i, j + 1));
            }
        std::println("{:>10.0f} píxeles{:>19}{:>13}{:>15.2f}", tamano, pintados, sombreados,
                     static_cast<double>(sombreados) / static_cast<double>(pintados));
    }
}
