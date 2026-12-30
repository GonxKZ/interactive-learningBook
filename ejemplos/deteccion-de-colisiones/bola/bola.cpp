#include <cmath>
#include <print>

// region: mover
constexpr double maximo = 30;     // MAXMOVE
constexpr double velocidad = 20;  // MT_FATSHOT, en info.c
constexpr double radio = 6;

// ¿Toca la pared alguna vez? Solo se mira en los sitios donde para.
bool choca(double desde, double paso, double pared, double grosor) {
    double x = desde;
    for (int fotograma = 0; fotograma < 60; ++fotograma) {
        double falta = paso;
        do {
            // Como P_XYMovement. Si es mucho, primero la mitad.
            const double trozo = falta > maximo / 2 ? falta / 2 : falta;
            x += trozo;
            falta -= trozo;
            // Una pared son dos líneas, una por cada cara.
            if (std::abs(x - pared) < radio) return true;
            if (std::abs(x - (pared + grosor)) < radio) return true;
        } while (falta != 0);
    }
    return false;
}
// endregion

int main() {
    std::println("bolas que atraviesan una pared, de cada 100");
    std::println("{:>14} {:>12} {:>12}", "grosor", "hacia el +x", "hacia el -x");
    for (const double grosor : {0.0, 8.0, 16.0, 24.0, 32.0}) {
        int este = 0, oeste = 0;
        constexpr int salidas = 10'000;
        for (int k = 0; k < salidas; ++k) {
            const double d = 200 + velocidad * (k + 0.5) / salidas;
            este += !choca(-d, velocidad, 0, grosor);
            oeste += !choca(d + grosor, -velocidad, 0, grosor);
        }
        std::println("{:>14} {:>12.0f} {:>12.0f}", grosor, 100.0 * este / salidas,
                     100.0 * oeste / salidas);
    }
}
