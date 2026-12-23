#include <print>
#include "trazos.hpp"

int main() {
    std::mt19937 azar{1994};
    Lienzo lienzo{64, 48};
    Historial historial;
    // region: propiedad
    // Las fotos solo sirven para comparar. El historial no las usa.
    std::vector<Lienzo> fotos{lienzo};
    std::size_t aqui = 0;
    long comprobadas = 0;
    for (int i = 0; i < 20'000; ++i) {
        const auto que = azar() % 5;
        if (que < 2 && historial.deshaz(lienzo)) {
            --aqui;
        } else if (que == 2 && historial.rehaz(lienzo)) {
            ++aqui;
        } else if (que > 2) {
            std::unique_ptr<Orden> o = std::make_unique<Pintar>(
                trazo(lienzo, azar, 20, 2), azar());
            if (que == 4) o = std::make_unique<ConCopia>(std::move(o));
            historial.haz(std::move(o), lienzo);
            fotos.resize(++aqui, lienzo);
            fotos.push_back(lienzo);
        }
        if (lienzo != fotos[aqui]) {
            std::println("NO COINCIDE en el paso {}", i);
            return 1;
        }
        ++comprobadas;
    }
    // endregion
    std::println("{} pasos entre hacer, deshacer y rehacer, y siempre igual",
                 comprobadas);
    // La macro, en un lienzo en blanco y en otro de color 7.
    Lienzo blanco{64, 48}, otro{64, 48};
    std::ranges::fill(otro.pixeles, 7);
    historial.repite(blanco);
    historial.repite(otro);
    std::println("la macro deja la misma imagen en otro lienzo: {}",
                 blanco == lienzo ? "sí" : "no");
    while (historial.deshaz(lienzo)) continue;
    std::println("y después el primero se deshace entero: {}",
                 lienzo == Lienzo{64, 48} ? "sí" : "no");
}
