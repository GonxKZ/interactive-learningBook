#include <algorithm>
#include <print>
#include <random>

#include "ejes.hpp"

void mirar(const char* nombre, const Poligono& a, const Poligono& b) {
    const Hueco x = mejorCara(a, b), y = mejorCara(b, a);
    // La normal va siempre de `a` hacia `b`.
    const bool deA = x.cuanto >= y.cuanto;
    const Vec2 n = deA ? x.normal : Vec2{} - y.normal;
    std::println("{:<26} {:>7.3f} m, normal ({:.2f}, {:.2f})", nombre,
                 deA ? x.cuanto : y.cuanto, n.x + 0.0, n.y + 0.0);
}

int main() {
    const Poligono mesa = caja({0, 0}, 2, 1, 0);
    mirar("al lado, separadas", mesa, caja({1.7, 0.2}, 1, 1, 0));
    mirar("encima, metida un poco", mesa, caja({0.3, 0.95}, 1, 1, 0));
    mirar("en la esquina, girada 45", mesa, caja({1.6, 1.1}, 1, 1, 45));
    mirar("en diagonal, separadas", mesa, caja({1.8, 1.4}, 1, 1, 0));

    // region: falsas
    // Dos cajas largas y giradas al azar. ¿Cuántas veces se solapan las cajas
    // alineadas que las envuelven sin que se toquen ellas?
    std::mt19937 azar{6};
    const auto entre = [&](double a, double b) {
        return a + (b - a) * (azar() / 4294967296.0);
    };
    int pasan = 0, tocan = 0;
    for (int k = 0; k < 100'000; ++k) {
        const Poligono a = caja({0, 0}, 4, 0.2, entre(0, 180));
        const Poligono b =
            caja({entre(-4, 4), entre(-4, 4)}, 4, 0.2, entre(0, 180));
        const auto [ax, aX] = std::ranges::minmax(a, {}, &Vec2::x);
        const auto [ay, aY] = std::ranges::minmax(a, {}, &Vec2::y);
        const auto [bx, bX] = std::ranges::minmax(b, {}, &Vec2::x);
        const auto [by, bY] = std::ranges::minmax(b, {}, &Vec2::y);
        if (ax.x > bX.x || bx.x > aX.x || ay.y > bY.y || by.y > aY.y) continue;
        ++pasan;
        tocan += std::max(mejorCara(a, b).cuanto, mejorCara(b, a).cuanto) < 0;
    }
    // endregion
    std::println("palos de 4 m: de {} parejas que pasan, se tocan {}", pasan,
                 tocan);
}
