#include <print>

#include "gjk.hpp"

int main() {
    constexpr double margen = 0.02;
    // region: margen
    // El núcleo es la forma menos 2 cm por cada lado. La forma entera es
    // todo lo que queda a menos de 2 cm del núcleo.
    constexpr double quita = 2 * margen;
    const Poligono suelo = caja({0, -0.5}, 4 - quita, 1 - quita, 0);
    for (const double altura : {0.01, 0.0, -0.01, -0.03, -0.05}) {
        const Poligono nucleo =
            caja({0, 0.5 + altura}, 1 - quita, 1 - quita, 0);
        const Cercanos c = gjk(suelo, nucleo);
        const double metido = 2 * margen - c.distancia;
        std::print("a {:>3.0f} mm: núcleos a {:>2.0f} mm, ", 1000 * altura,
                   1000 * c.distancia);
        if (metido < 1e-9) {
            std::println("no se meten");
        } else if (c.distancia > 0) {
            const Vec2 n = (1 / c.distancia) * (c.b - c.a);
            std::println("metida {:.0f} mm, normal ({:.0f}, {:.0f})",
                         1000 * metido, n.x + 0.0, n.y + 0.0);
        } else {
            std::println("GJK ya no sabe hacia dónde sacarla");
        }
    }
    // endregion
}
