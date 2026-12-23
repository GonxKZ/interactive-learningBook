// Dos telas onduladas que se cruzan, con dos millones de triángulos.
#pragma once
#include <cmath>
#include <vector>

#include "triangulo.hpp"

constexpr int ANCHO = 1024, ALTO = 512;

struct Escena {
    static constexpr int COLUMNAS = 1024, FILAS = 512;
    std::vector<Vertice> puntos;
    std::vector<int> indices;
    Escena() {
        for (int tela = 0; tela < 2; ++tela) {
            const int base = static_cast<int>(puntos.size());
            for (int j = 0; j <= FILAS; ++j)
                for (int i = 0; i <= COLUMNAS; ++i) {
                    const double u = 1.0 * i / COLUMNAS, v = 1.0 * j / FILAS;
                    const double z = tela == 0 ? 0.5 + 0.2 * std::sin(19 * u) * std::sin(13 * v) : 0.2 + 0.6 * u + 0.05 * std::sin(47 * v);
                    const double x = 8 + (ANCHO - 16) * u + 3 * std::sin(31 * v), y = 8 + (ALTO - 16) * v + 3 * std::sin(23 * u);
                    puntos.push_back({static_cast<int>(std::lround(x * UNO)), static_cast<int>(std::lround(y * UNO)),
                                      std::llround(z * (1 << 29))});
                }
            for (int j = 0; j < FILAS; ++j)
                for (int i = 0; i < COLUMNAS; ++i) {
                    const int a = base + j * (COLUMNAS + 1) + i, b = a + COLUMNAS + 1;
                    indices.insert(indices.end(), {a, a + 1, b, a + 1, b + 1, b});
                }
        }
    }
    int triangulos() const { return static_cast<int>(indices.size() / 3); }
};

// region: junta
// 30 bits de profundidad, 27 de grupo y 7 de triángulo.
__host__ __device__ inline unsigned long long junta(std::int64_t z, int t) {
    return static_cast<unsigned long long>(z) << 34 |
           static_cast<unsigned long long>(t / 128) << 7 | t % 128;
}
// endregion
