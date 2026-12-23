#pragma once
#include <cmath>
#include <vector>

#include "bsp.hpp"

// Una plaza de 40 × 40 con columnas cuadradas, cada una girada a su aire.
inline std::vector<Pared> plaza(int por_lado) {
    std::vector<Pared> paredes;
    const double hueco = 40.0 / por_lado;
    for (int k = 0; k < por_lado * por_lado; k++) {
        Punto c{(k % por_lado + 0.5) * hueco,
                (k / por_lado + 0.5) * hueco};
        double giro = k * 2.399963, radio = hueco * 0.3;
        for (int i = 0; i < 4; i++) {
            auto esquina = [&](int j) {
                double a = giro + j * 1.5707963267948966;
                return Punto{c.x + radio * std::cos(a),
                             c.y + radio * std::sin(a)};
            };
            // En este sentido, lo de delante es lo de fuera.
            paredes.push_back({esquina(i + 1), esquina(i), k * 4 + i});
        }
    }
    return paredes;
}

// Dos columnas, una derecha y otra torcida. Son las del dibujo.
inline std::vector<Pared> dos_columnas() {
    const Punto a{2, 2}, b{2, 6}, c{6, 6}, d{6, 2};
    const Punto e{9, 4}, f{12, 7}, g{15, 4}, h{12, 1};
    return {{a, b, 0}, {b, c, 1}, {c, d, 2}, {d, a, 3},
            {e, f, 4}, {f, g, 5}, {g, h, 6}, {h, e, 7}};
}
