#include <cmath>
#include <print>
#include <random>
#include <set>

// region: numeros
constexpr double casilla = 128;  // MAPBLOCKUNITS
constexpr double radio = 20;     // el soldado zombi, en info.c
constexpr double alcance = 2048;  // MISSILERANGE

// endregion

struct Punto {
    double x, y;
};

int enCasilla(double v) {
    return static_cast<int>(std::floor(v / casilla));
}

// Como PIT_AddThingIntercepts, mira si el tiro cruza una diagonal.
bool cruzaElCuerpo(Punto tirador, Punto d, Punto monstruo) {
    const double s = d.x * d.y > 0 ? 1 : -1;
    const auto lado = [&](double x, double y) {
        return d.x * (y - tirador.y) - d.y * (x - tirador.x);
    };
    const double a = lado(monstruo.x - radio, monstruo.y + s * radio);
    const double b = lado(monstruo.x + radio, monstruo.y - s * radio);
    return (a > 0) != (b > 0);
}

// region: casilla
// Solo se buscan monstruos en las casillas por las que pasa el tiro.
bool pasaPorSuCasilla(Punto p, Punto d, Punto monstruo) {
    const int cx = enCasilla(monstruo.x), cy = enCasilla(monstruo.y);
    double entra = 0, sale = 1;
    const auto eje = [&](double o, double v, int c) {
        const double t1 = (c * casilla - o) / v;
        const double t2 = ((c + 1) * casilla - o) / v;
        entra = std::max(entra, std::min(t1, t2));
        sale = std::min(sale, std::max(t1, t2));
    };
    eje(p.x, d.x, cx);
    eje(p.y, d.y, cy);
    return entra <= sale;
}
// endregion

double entre(std::mt19937& azar, double a, double b) {
    return a + (b - a) * (azar() / 4294967296.0);
}

int main() {
    std::mt19937 azar{1993};
    for (const double lejos : {48.0, 128.0, 512.0}) {
        long dados = 0, perdidos = 0;
        while (dados < 1'000'000) {
            const Punto monstruo{entre(azar, 1280, 1408), entre(azar, 1280, 1408)};
            const double g = entre(azar, 0, 6.283185307179586);
            const Punto yo{monstruo.x + lejos * std::cos(g),
                           monstruo.y + lejos * std::sin(g)};
            // Se apunta a un sitio cualquiera del cuerpo.
            const double t = g + 3.141592653589793 +
                             std::asin(entre(azar, -radio, radio) / lejos);
            const Punto d{alcance * std::cos(t), alcance * std::sin(t)};
            if (!cruzaElCuerpo(yo, d, monstruo)) continue;
            ++dados;
            perdidos += !pasaPorSuCasilla(yo, d, monstruo);
        }
        std::println("a {:>3} unidades: de un millón de tiros al cuerpo, "
                     "{} no hacen nada",
                     lejos, perdidos);
    }
}
