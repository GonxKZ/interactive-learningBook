#include <algorithm>
#include <print>

#include "gjk.hpp"

int main() {
    constexpr double dt = 1.0 / 60, radio = 0.1;
    const Poligono caja{{0, -3}, {2, -3}, {2, 0}, {0, 0}};
    // region: fantasma
    // Una pelota cae a 60 m/s, sin rozar la caja que tiene a la derecha.
    const Vec2 pelota{-0.3, 0.5};
    Vec2 v{0, -60};
    const Cercanos c = gjk(caja, {pelota});
    const Vec2 n = (1 / c.distancia) * (c.b - c.a);
    const double hueco = c.distancia - radio;
    const double empuje = std::max(0.0, -punto(v, n) - hueco / dt);
    // endregion
    const Vec2 libre = pelota + dt * v;
    v = v + empuje * n;
    const Vec2 fin = pelota + dt * v;
    std::println("lo más próximo es la esquina ({:.0f}, {:.0f}), a {:.0f} cm",
                 c.a.x, c.a.y, 100 * hueco);
    std::println("sin contacto acabaría en ({:.2f}, {:.2f}), a {:.0f} cm de la caja",
                 libre.x, libre.y, 100 * (-libre.x - radio));
    std::println("con el contacto acaba en ({:.2f}, {:.2f})", fin.x, fin.y);
    std::println("de (0, -60) m/s pasa a ({:.1f}, {:.1f})", v.x, v.y);
}
