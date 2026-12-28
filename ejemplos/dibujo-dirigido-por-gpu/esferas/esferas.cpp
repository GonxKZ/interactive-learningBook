// Seguir un rayo por un campo que dice a qué distancia está lo más cercano.
#include <algorithm>
#include <cmath>
#include <print>
#include <random>
#include <vector>

struct V {
    double x, y, z;
};
V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
V operator*(V a, double k) { return {a.x * k, a.y * k, a.z * k}; }
double largo(V a) { return std::sqrt(a.x * a.x + a.y * a.y + a.z * a.z); }

double caja(V p, V centro, V medio) {
    const double x = std::abs(p.x - centro.x) - medio.x, y = std::abs(p.y - centro.y) - medio.y,
                 z = std::abs(p.z - centro.z) - medio.z;
    return largo({std::max(x, 0.0), std::max(y, 0.0), std::max(z, 0.0)}) + std::min(std::max({x, y, z}), 0.0);
}

// Metros. Una habitación de 10 por 4 por 10 con una bola y dos armarios.
double campo(V p) {
    const double paredes = std::min({p.x, 10 - p.x, p.y, 4 - p.y, p.z, 10 - p.z});
    const double bola = largo(p + V{-7, -1, -6}) - 1;
    const double alto = caja(p, {2, 1.2, 8}, {0.5, 1.2, 0.3}), bajo = caja(p, {8.5, 0.5, 2}, {0.8, 0.5, 0.4});
    return std::min({paredes, bola, alto, bajo});
}

// region: sigue
// Avanza lo que el campo garantiza que está vacío, hasta quedarse pegado.
template <typename Campo>
double sigue(Campo campo, V desde, V hacia, int& pasos) {
    double lleva = 0;
    for (; pasos < 500 && lleva < 30; ++pasos) {
        const double libre = campo(desde + hacia * lleva);
        if (libre < 0.001) break;
        lleva += libre;
    }
    return lleva;
}
// endregion

// region: tabique
// Una habitación de 5 m partida por un tabique de 6 cm. El campo se guarda
// cada 20 cm y entre muestra y muestra se interpola.
constexpr double VOXEL = 0.2;
double muestra(int i) {
    const double x = i * VOXEL;
    return std::min({x, 5 - x, std::abs(x - 2.5) - 0.03});
}
double guardado(double x) {
    const int i = std::clamp(static_cast<int>(x / VOXEL), 0, 24);
    const double t = x / VOXEL - i;
    return muestra(i) * (1 - t) + muestra(i + 1) * t;
}
// endregion

int main() {
    std::mt19937 azar{3};
    std::normal_distribution<double> n;
    const V ojo{5, 1.7, 5};
    std::vector<int> cuantos;
    double camino = 0;
    constexpr int RAYOS = 100000;
    for (int i = 0; i < RAYOS; ++i) {
        const V d{n(azar), n(azar), n(azar)};
        int pasos = 0;
        camino += sigue(campo, ojo, d * (1 / largo(d)), pasos);
        cuantos.push_back(pasos);
    }
    std::ranges::sort(cuantos);
    std::println("{} rayos, {:.2f} m de media hasta el choque", RAYOS, camino / RAYOS);
    std::println("pasos: la mitad da {} o menos, y uno de cada cien, más de {}", cuantos[RAYOS / 2], cuantos[RAYOS * 99 / 100]);
    std::println("con pasos fijos de 1 cm serían {:.0f} de media\n", camino / RAYOS * 100);

    for (const double engorda : {0.0, VOXEL / 2}) {
        int pasan = 0;
        for (int i = 0; i < 1000; ++i) {
            int pasos = 0;
            const V d{n(azar), n(azar), n(azar)};
            const double x = std::abs(d.x) / largo(d);  // hacia el tabique
            const auto suyo = [&](V p) { return guardado(std::clamp(p.x, 0.0, 5.0)) - engorda; };
            const double lejos = sigue(suyo, {0.7, 0, 0}, {x, 0, 0}, pasos);
            pasan += 0.7 + lejos * x > 2.6 ? 1 : 0;
        }
        std::println("tabique {}: lo atraviesan {} rayos de 1000", engorda == 0 ? "como sale" : "engordado", pasan);
    }
}
