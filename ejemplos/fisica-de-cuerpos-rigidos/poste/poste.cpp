// Una caja de 1 kg y un metro de lado apoyada en un poste de 25 cm. Toca en las dos esquinas del poste.
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <print>
#include <string_view>

constexpr double G = 9.8, H = 1.0 / 60;
constexpr double W = 1, WI = 6;  // 1 / masa y 1 / inercia

// region: caja
struct Contacto {
    double x;         // a cuánto queda del centro de la caja
    double suma = 0;  // lo que ha empujado
};
struct Caja {
    double v = 0, giro = 0;
    Contacto c[2] = {{-0.125}, {0.125}};
};
// endregion

// region: resolver
void resolver(Caja& caja, Contacto& c, bool acumulado) {
    double sube = caja.v + caja.giro * c.x;
    double p = -sube / (W + c.x * c.x * WI);
    if (acumulado) {
        double antes = c.suma;
        c.suma = std::max(antes + p, 0.0);
        p = c.suma - antes;
    } else {
        p = std::max(p, 0.0);
        c.suma += p;
    }
    caja.v += p * W;
    caja.giro += p * c.x * WI;
}
// endregion

int main(int argc, char** argv) {
    bool acumulado = argc > 1 && std::string_view{argv[1]} == "acumulado";
    int vueltas = argc > 2 ? std::atoi(argv[2]) : 10;
    Caja caja;
    caja.v -= G * H;
    std::println("vuelta  izquierdo  derecho   sube a     gira a");
    for (int k = 1; k <= vueltas; ++k) {
        for (Contacto& c : caja.c) resolver(caja, c, acumulado);
        if (k <= 3 || k == vueltas)
            std::println("{:6}{:11.3f}{:9.3f}{:9.4f}{:11.4f}", k, caja.c[0].suma, caja.c[1].suma,
                         std::abs(caja.v) < 5e-5 ? 0 : caja.v, std::abs(caja.giro) < 5e-5 ? 0 : caja.giro);
    }
    std::println("cada uno tendría que llevar la mitad de {:.3f}", G * H);
}
