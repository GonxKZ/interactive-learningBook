// El borde de una figura roja, reducido a la mitad y puesto sobre blanco.
#include <algorithm>
#include <array>
#include <cmath>
#include <print>
#include <vector>

// region: pixel
struct Pixel {
    double r, v, a, alfa;
};

// El color va entero y el alfa aparte.
Pixel sobre_directo(Pixel d, Pixel f) {
    const double q = 1 - d.alfa;
    return {d.r * d.alfa + f.r * q, d.v * d.alfa + f.v * q,
            d.a * d.alfa + f.a * q, d.alfa + f.alfa * q};
}

// El color ya viene multiplicado por su alfa.
Pixel sobre(Pixel d, Pixel f) {
    const double q = 1 - d.alfa;
    return {d.r + f.r * q, d.v + f.v * q, d.a + f.a * q,
            d.alfa + f.alfa * q};
}
// endregion

// region: media
Pixel media(Pixel p, Pixel q) {
    return {(p.r + q.r) / 2, (p.v + q.v) / 2, (p.a + q.a) / 2,
            (p.alfa + q.alfa) / 2};
}
// endregion

int main() {
    // Una fila que cruza el borde: tres píxeles rojos y tres vacíos.
    const Pixel rojo{1, 0, 0, 1}, nada{0, 0, 0, 0}, blanco{1, 1, 1, 1};
    const std::array<Pixel, 6> fila{rojo, rojo, rojo, nada, nada, nada};
    for (const bool multiplicado : {false, true}) {
        std::print("{:<16}", multiplicado ? "premultiplicado" : "directo");
        for (std::size_t i = 0; i < fila.size(); i += 2) {
            const Pixel m = media(fila[i], fila[i + 1]);
            const Pixel p = multiplicado ? sobre(m, blanco) : sobre_directo(m, blanco);
            std::print("  ({:3.0f}, {:3.0f}, {:3.0f})", 255 * p.r, 255 * p.v, 255 * p.a);
        }
        std::println("");
    }
}
