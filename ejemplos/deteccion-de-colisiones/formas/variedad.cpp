#include <format>
#include <print>
#include <random>
#include <string>

#include "recorte.hpp"

std::string borde(int b) {
    return b < 4 ? std::format("mesa {}", b) : std::format("caja {}", b - 4);
}

int main() {
    // region: empujar
    // Una caja de 1 m, metida un centímetro en una mesa de 2 m. Se la empuja
    // hasta que asoma por la derecha.
    const Poligono mesa = caja({0, 0}, 2, 1, 0);
    for (const double x : {0.2, 0.4, 0.6, 0.8}) {
        const Variedad v = tocar(mesa, caja({x, 0.99}, 1, 1, 0), 0.001);
        std::println("caja en {:.1f}", x);
        for (const Contacto& c : v.puntos)
            std::println("  en ({:+.2f}, {:.2f}), {:.0f} mm, {} con {}", c.donde.x,
                         c.donde.y, 1000 * c.metido, borde(c.borde1),
                         borde(c.borde2));
    }
    // endregion

    // region: dudar
    // Una caja metida lo mismo por arriba que por el lado, que tiembla una
    // décima de milímetro. ¿Cuántas veces cambia la normal de un paso a otro?
    std::mt19937 azar{8};
    for (const double ventaja : {0.0, 0.001}) {
        int cambios = 0;
        bool antes = false;
        for (int k = 0; k < 1000; ++k) {
            const double t = 0.0001 * (azar() / 4294967296.0 - 0.5);
            const Poligono b = caja({1.45, 0.95 + t}, 1, 1, 0);
            const Variedad v = tocar(mesa, b, ventaja);
            const bool ahora = std::abs(v.normal.x) > 0.7;
            cambios += k > 0 && ahora != antes;
            antes = ahora;
        }
        std::println("con {} mm de ventaja: {} cambios en 1000 pasos", 1000 * ventaja,
                     cambios);
    }
    // endregion
}
