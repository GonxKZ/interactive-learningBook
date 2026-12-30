// Un brazo de dos huesos que se retuerce y que se dobla.
#include <algorithm>
#include <array>
#include <cmath>
#include <numbers>
#include <print>
#include <string>
#include <vector>

struct P3 {
    double x, y, z;
};
struct Pose {
    double retuerce, dobla;  // en radianes
};
constexpr double RADIO = 1, CODO = 4;  // el brazo va de x = 0 a x = 8

// region: hueso
// Dónde acaba un punto si lo lleva el segundo hueso, el del antebrazo.
P3 mover(P3 p, Pose pose) {
    const P3 q{p.x - CODO, p.y, p.z};  // visto desde el codo
    const double c = std::cos(pose.retuerce), s = std::sin(pose.retuerce);
    const P3 r{q.x, q.y * c - q.z * s, q.y * s + q.z * c};
    const double d = std::cos(pose.dobla), e = std::sin(pose.dobla);
    return {CODO + r.x * d - r.y * e, r.x * e + r.y * d, r.z};
}
// endregion

// region: mezclar
struct Vertice {
    P3 sitio;
    std::array<int, 2> huesos;
    std::array<double, 2> pesos;  // suman 1
};

P3 mezclar(const Vertice& v, Pose pose) {
    P3 total{0, 0, 0};
    for (std::size_t i = 0; i < 2; ++i) {
        const P3 p = v.huesos[i] == 0 ? v.sitio : mover(v.sitio, pose);
        total.x += v.pesos[i] * p.x;
        total.y += v.pesos[i] * p.y;
        total.z += v.pesos[i] * p.z;
    }
    return total;
}
// endregion

// region: pesos
// Cerca del codo mandan los dos huesos, y de lejos uno solo.
Vertice vertice(double x, double y, double z) {
    const double segundo = std::clamp(0.5 + (x - CODO) / 3, 0.0, 1.0);
    return {{x, y, z}, {0, 1}, {1 - segundo, segundo}};
}
// endregion

constexpr double GRADO = std::numbers::pi / 180;

void retorcer() {
    constexpr int COLUMNAS = 49, FILAS = 9;
    for (int grados : {0, 90, 150, 180}) {
        const auto radio = [&](double x) {
            const P3 p = mezclar(vertice(x, RADIO, 0), {grados * GRADO, 0});
            return std::hypot(p.y, p.z);
        };
        std::println("retorcido {} grados, el codo tiene un radio de {:.2f}", grados, radio(CODO));
        for (int f = 0; f < FILAS; ++f) {
            const double alto = 1 - 2.0 * f / (FILAS - 1);
            std::string linea;
            for (int c = 0; c < COLUMNAS; ++c) {
                const double x = 2 * CODO * c / (COLUMNAS - 1);
                linea += std::abs(alto) <= radio(x) + 1e-9 ? (x < CODO ? '1' : '2') : ' ';
            }
            std::println("  {}", linea.substr(0, linea.find_last_not_of(' ') + 1));
        }
    }
}

void doblar(int grados) {
    constexpr int COLUMNAS = 48, FILAS = 22;
    std::vector<std::string> papel(FILAS, std::string(COLUMNAS, ' '));
    for (int i = 0; i <= 1600; ++i)
        for (int j = -200; j <= 200; ++j) {
            const double x = 2 * CODO * i / 1600;
            const P3 p = mezclar(vertice(x, RADIO * j / 200, 0), {0, grados * GRADO});
            const int c = int(p.x * 6 + 0.5), f = FILAS - 1 - int((p.y + 1) * 3 + 0.5);
            if (f >= 0 && f < FILAS && c >= 0 && c < COLUMNAS) papel[std::size_t(f)][std::size_t(c)] = x < CODO ? '1' : '2';
        }
    std::println("doblado {} grados", grados);
    for (const std::string& l : papel)
        if (l.find_first_not_of(' ') != std::string::npos) std::println("  {}", l.substr(0, l.find_last_not_of(' ') + 1));
}

int main(int argc, char**) {
    if (argc > 1) doblar(120);
    else retorcer();
}
