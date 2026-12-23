// El cielo que llega a cada punto de un suelo, con muy pocos rayos.
#include <algorithm>
#include <cmath>
#include <functional>
#include <print>
#include <random>
#include <vector>

constexpr int LADO = 256;       // píxeles, uno por centímetro de suelo
constexpr int SONDA = 16;       // una cada 16 píxeles, en las dos direcciones
constexpr double TECHO = 120;   // cm
std::mt19937 azar{5};
double al_azar() { return std::uniform_real_distribution<double>{0, 1}(azar); }

// Un techo con un agujero cuadrado de 60 cm y, debajo, un poste de 8 por 8.
double cielo(double x, double y, double a, double b) {
    // Una dirección repartida según el coseno, con dos números al azar.
    const double r = std::sqrt(a), g = 2 * std::acos(-1.0) * b, z = std::sqrt(1 - a);
    const double dx = r * std::cos(g), dy = r * std::sin(g);
    const auto entra = [](double p, double d, double desde, double hasta) {
        const double t0 = (desde - p) / d, t1 = (hasta - p) / d;
        return std::pair{std::min(t0, t1), std::max(t0, t1)};
    };
    const auto [x0, x1] = entra(x, dx, 148, 156);
    const auto [y0, y1] = entra(y, dy, 122, 130);
    if (std::max({x0, y0, 0.0}) < std::min({x1, y1, 60 / z})) return 0;
    const double k = TECHO / std::max(z, 1e-6);
    return std::abs(x + dx * k - 100) < 30 && std::abs(y + dy * k - 128) < 30 ? 1 : 0;
}

using Imagen = std::vector<double>;
Imagen pinta(const std::function<double(int, int)>& punto) {
    Imagen i;
    for (int y = 0; y < LADO; ++y)
        for (int x = 0; x < LADO; ++x) i.push_back(punto(x, y));
    return i;
}
// `n` por `n` rayos, uno al azar en cada casilla.
double con_rayos(double x, double y, int n) {
    double suma = 0;
    for (int j = 0; j < n; ++j)
        for (int i = 0; i < n; ++i) suma += cielo(x, y, (i + al_azar()) / n, (j + al_azar()) / n);
    return suma / (n * n);
}

int main() {
    const Imagen buena = pinta([](int x, int y) { return con_rayos(x, y, 20); });
    const Imagen uno = pinta([](int x, int y) { return con_rayos(x, y, 1); });

    constexpr int POR_LADO = LADO / SONDA + 1;
    std::vector<double> sondas;
    for (int j = 0; j < POR_LADO; ++j)
        for (int i = 0; i < POR_LADO; ++i) sondas.push_back(con_rayos(i * SONDA, j * SONDA, 8));
    // region: reparte
    const Imagen repartida = pinta([&](int x, int y) {
        const int i = x / SONDA, j = y / SONDA;
        const double u = 1.0 * (x % SONDA) / SONDA, v = 1.0 * (y % SONDA) / SONDA;
        const auto s = [&](int a, int b) {
            return sondas[static_cast<std::size_t>(b * POR_LADO + a)];
        };
        return (s(i, j) * (1 - u) + s(i + 1, j) * u) * (1 - v) +
               (s(i, j + 1) * (1 - u) + s(i + 1, j + 1) * u) * v;
    });
    // endregion

    double media = 0;
    for (const double v : buena) media += v / (LADO * LADO);
    const auto dice = [&](const char* como, double rayos, const Imagen& i) {
        double suma = 0, sombra = 0;
        for (std::size_t p = 0; p < i.size(); ++p) suma += (i[p] - buena[p]) * (i[p] - buena[p]);
        // Los ocho píxeles pegados al poste por el lado que no ve el agujero.
        for (int y = 122; y < 130; ++y) sombra += i[static_cast<std::size_t>(y * LADO + 157)] / 8;
        std::println("{:<26}{:>10.2f}{:>11.0f} %{:>14.3f}", como, rayos, 100 * std::sqrt(suma / LADO / LADO) / media, sombra);
    };
    std::println("{:<26}{:>10}{:>13}{:>14}", "", "por píxel", "error", "tras el poste");
    dice("con 400 rayos", 400, buena);
    dice("con uno", 1, uno);
    dice("64 en cada sonda", 64.0 / (SONDA * SONDA), repartida);
}
