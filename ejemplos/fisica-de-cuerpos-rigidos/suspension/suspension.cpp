// La rueda de un coche cuelga de un muelle con amortiguador. Se aparta un metro y se suelta.
#include <algorithm>
#include <cmath>
#include <numbers>
#include <print>

constexpr double H = 1.0 / 60, MASA = 20, AMORTIGUA = 0.1;

struct Rueda {
    double x = 1, v = 0;
};

// region: muelle
void muelle(Rueda& r, double k, double c) {
    r.v += (-k * r.x - c * r.v) / MASA * H;
    r.x += r.v * H;
}
// endregion

// region: blanda
void blanda(Rueda& r, double k, double c) {
    double gamma = 1 / (H * (c + H * k));
    double beta = H * k / (c + H * k);
    double p = -(r.v + beta * r.x / H) / (1 / MASA + gamma);
    r.v += p / MASA;
    r.x += r.v * H;
}
// endregion

// region: implicito
void implicito(Rueda& r, double k, double c) {
    r.v = (r.v - H * k / MASA * r.x) / (1 + H * c / MASA + H * H * k / MASA);
    r.x += r.v * H;
}
// endregion

double lo_mas_lejos(auto paso, double veces_por_segundo) {
    double w = 2 * std::numbers::pi * veces_por_segundo;
    double k = MASA * w * w, c = 2 * MASA * AMORTIGUA * w;
    Rueda r;
    double lejos = 0;
    for (int i = 0; i < 60; ++i) {
        paso(r, k, c);
        lejos = std::max(lejos, std::abs(r.x));
    }
    return lejos;
}

int main() {
    std::println("oscila a      muelle     blanda  implícito");
    for (double f : {1, 5, 15, 20, 60, 600})
        std::println("{:5} Hz {:9.3g} m {:8.3g} m {:8.3g} m", f, lo_mas_lejos(muelle, f), lo_mas_lejos(blanda, f),
                     lo_mas_lejos(implicito, f));
}
