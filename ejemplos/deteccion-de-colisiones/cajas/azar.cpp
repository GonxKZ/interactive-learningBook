#include <array>
#include <print>

#include "arbol.hpp"

int main() {
    // region: cajas
    const std::array<std::pair<const char*, Caja>, 4> formas{{
        {"un cubo de 2 m", {{-1, -1, -1}, {1, 1, 1}}},
        {"una puerta", {{-0.5f, -1, -0.05f}, {0.5f, 1, 0.05f}}},
        {"un poste", {{-0.1f, -2, -0.1f}, {0.1f, 2, 0.1f}}},
        {"una losa", {{-2, -0.1f, -2}, {2, 0.1f, 2}}},
    }};
    // endregion
    // region: rayos
    // Rayos en todas las direcciones, repartidos por igual por el espacio. Cada
    // uno cruza de lado a lado una esfera de 3 metros de radio.
    std::mt19937 azar{3};
    constexpr int rayos = 4'000'000;
    std::array<int, 4> veces{};
    for (int k = 0; k < rayos; ++k) {
        const float z = entre(azar, -1, 1), g = entre(azar, 0, 6.2831853f);
        const float s = std::sqrt(1 - z * z);
        const Vec3 d{s * std::cos(g), s * std::sin(g), z};
        // Un punto del disco que mira de frente a la dirección del rayo.
        const Vec3 u{-std::sin(g), std::cos(g), 0};
        const Vec3 v{-z * std::cos(g), -z * std::sin(g), s};
        const float r = 3 * std::sqrt(entre(azar, 0, 1));
        const float h = entre(azar, 0, 6.2831853f);
        const float a = r * std::cos(h), b = r * std::sin(h);
        const Vec3 m{a * u.x + b * v.x, a * u.y + b * v.y, a * u.z + b * v.z};
        const Rayo rayo{{m.x - 3 * d.x, m.y - 3 * d.y, m.z - 3 * d.z},
                        {6 * d.x, 6 * d.y, 6 * d.z}};
        for (std::size_t i = 0; i < formas.size(); ++i)
            veces[i] += toca(rayo, formas[i].second);
    }
    // endregion
    std::println("{:<16} {:>8} {:>9} {:>10} {:>14}", "", "área", "volumen",
                 "la tocan", "por m2 de área");
    for (std::size_t i = 0; i < formas.size(); ++i) {
        const Caja& c = formas[i].second;
        const float volumen = (c.hasta.x - c.desde.x) * (c.hasta.y - c.desde.y) *
                              (c.hasta.z - c.desde.z);
        const double parte = 100.0 * veces[i] / rayos;
        std::println("{:<16} {:>6.2f}m2 {:>7.2f}m3 {:>8.2f} % {:>12.3f} %",
                     formas[i].first, area(c), volumen, parte, parte / area(c));
    }
}
