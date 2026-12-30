// Una habitación con una ventana al sol, vista por la misma cámara.
#include <array>
#include <numbers>
#include <print>
#include <string>

#include "srgb.hpp"

struct Sitio {
    std::string nombre;
    double lux, refleja;
    double nits() const { return lux * refleja / std::numbers::pi; }
};

// region: camara
// La luz más fuerte que cabe con una exposición, y lo que se guarda.
double tope(double ev) { return 1.2 * std::pow(2, ev); }

int cortar(double nits, double ev) {
    return octeto(a_srgb(nits / tope(ev)));
}
int doblar(double nits, double ev) {  // la curva de Reinhard
    const double x = nits / tope(ev);
    return octeto(a_srgb(x / (1 + x)));
}
// endregion

int main() {
    const std::array<Sitio, 6> escena{{{"debajo de la mesa", 10, 0.2},
                                       {"la pared", 150, 0.5},
                                       {"un libro, al lado de la lámpara", 1000, 0.8},
                                       {"la calle, a la sombra", 19'300, 0.2},
                                       {"la calle, al sol", 110'000, 0.2},
                                       {"una pared blanca al sol", 110'000, 0.8}}};
    // region: medir
    double suma = 0;
    for (const Sitio& s : escena) suma += std::log2(s.nits());
    const double media = std::pow(2, suma / escena.size());
    const double ev = std::log2(media * 100 / 12.5);
    // endregion
    std::println("{:<33}{:>8}   {:>9}  {:>9}  {:>9}", "", "cd/m²", "dentro", "fuera", "media");
    std::println("{:<33}{:>8}   {:>9}  {:>9}  {:>9}", "", "", "EV 6", "EV 15", std::format("EV {:.1f}", ev));
    for (const Sitio& s : escena) {
        std::print("{:<33}{:>8.1f}", s.nombre, s.nits());
        for (double e : {6.0, 15.0, ev}) std::print("   {:>4} {:>4}", cortar(s.nits(), e), doblar(s.nits(), e));
        std::println("");
    }
    std::println("\nen cada pareja, cortando en el blanco y con la curva");
}
