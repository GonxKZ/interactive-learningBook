// Un rosco cerrado, y cuántos píxeles dan sus caras de delante y las de
// detrás.
#include <cmath>
#include <numbers>
#include <print>
#include <string>
#include <vector>

#include "raster.hpp"

constexpr int ANCHO = 56, ALTO = 28, GORDO = 16;  // GORDO píxeles por letra a lo alto

struct P3 {
    double x, y, z;
};

P3 rosco(double u, double v) {  // dos vueltas, la grande y la del tubo
    const double r = 1 + 0.42 * std::cos(v);
    const P3 p{r * std::cos(u), r * std::sin(u), 0.42 * std::sin(v)};
    const double c = std::cos(1.25), s = std::sin(1.25);  // y se inclina
    return {p.x, p.y * c - p.z * s, p.y * s + p.z * c};
}

int main() {
    constexpr int VUELTA = 96, TUBO = 48, W = ANCHO * GORDO / 2, H = ALTO * GORDO;
    std::vector<std::array<Esquina, 3>> malla;
    const auto en = [](int i, int j) {
        const P3 p = rosco(2 * std::numbers::pi * i / VUELTA, 2 * std::numbers::pi * j / TUBO);
        const double w = 5 - p.z, e = 2.6 * H / 2;
        return Esquina{std::llround((W / 2.0 + e * p.x / w * 1.25) * 256), std::llround((H / 2.0 + e * p.y / w * 1.25) * 256),
                       1 - 1 / w, w};
    };
    for (int i = 0; i < VUELTA; ++i)
        for (int j = 0; j < TUBO; ++j) {
            const Esquina a = en(i, j), b = en(i + 1, j), c = en(i + 1, j + 1), d = en(i, j + 1);
            malla.push_back({a, b, c});
            malla.push_back({a, c, d});
        }
    std::vector<int> delante(W * H), detras(W * H);
    int de_frente = 0;
    for (auto t : malla) {
        // region: cual
        const std::int64_t doble = arista(t[0], t[1], t[2].x, t[2].y);
        const bool de_cara = doble > 0;
        // endregion
        de_frente += de_cara;
        if (!de_cara) std::swap(t[1], t[2]);
        rellenar(t, W, H, [&](const Trozo& p) { ++(de_cara ? delante : detras)[std::size_t(p.fila * W + p.columna)]; });
    }
    for (int f = ALTO - 1; f >= 0; --f) {
        std::string linea;
        for (int c = 0; c < ANCHO; ++c) {
            const std::size_t donde = std::size_t((f * GORDO + GORDO / 2) * W + c * GORDO / 2 + GORDO / 4);
            const int n = delante[donde] + detras[donde];
            linea += n == 0 ? ' ' : char('0' + n);
        }
        if (linea.find_first_not_of(' ') != std::string::npos)
            std::println("{}", linea.substr(0, linea.find_last_not_of(' ') + 1));
    }
    long a = 0, b = 0, impares = 0;
    for (std::size_t i = 0; i < delante.size(); ++i) a += delante[i], b += detras[i], impares += delante[i] != detras[i];
    std::println("{} de {} triángulos están de cara", de_frente, malla.size());
    std::println("píxeles de cara {}, de espaldas {}", a, b);
    std::println("sitios en los que no hay los mismos de cada clase: {}", impares);
}
