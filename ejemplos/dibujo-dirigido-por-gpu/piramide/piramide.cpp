// Una pirámide de profundidad, y qué pasa si se levanta con la media.
#include <algorithm>
#include <cmath>
#include <print>
#include <random>
#include <vector>

constexpr int LADO = 64;

struct Nivel {
    int lado;
    std::vector<double> z;
    double en(int x, int y) const { return z[static_cast<std::size_t>(y * lado + x)]; }
};

template <typename Junta>
std::vector<Nivel> levanta(const Nivel& base, Junta junta) {
    std::vector<Nivel> p{base};
    while (p.back().lado > 1) {
        const Nivel& abajo = p.back();
        Nivel n{abajo.lado / 2, {}};
        for (int y = 0; y < n.lado; ++y)
            for (int x = 0; x < n.lado; ++x)
                n.z.push_back(junta(abajo.en(2 * x, 2 * y), abajo.en(2 * x + 1, 2 * y),
                                    abajo.en(2 * x, 2 * y + 1), abajo.en(2 * x + 1, 2 * y + 1)));
        p.push_back(n);
    }
    return p;
}

struct Caja {
    int x0, y0, x1, y1;  // los píxeles que ocupa, los dos incluidos
    double cerca;
};

// region: cuatro
// Se sube hasta el nivel en el que la caja toca, como mucho, 2 por 2.
bool tapada(const std::vector<Nivel>& p, const Caja& c, int pasa = 1) {
    std::size_t n = 0;
    while ((c.x1 >> n) - (c.x0 >> n) > pasa ||
           (c.y1 >> n) - (c.y0 >> n) > pasa) ++n;
    double lejos = 0;
    for (const int y : {c.y0 >> n, c.y1 >> n})
        for (const int x : {c.x0 >> n, c.x1 >> n})
            lejos = std::max(lejos, p[n].en(x, y));
    return c.cerca > lejos;
}
// endregion

// region: nueve
// Un nivel más fino, en el que la caja toca hasta 3 por 3, leídas todas.
bool tapada_por_nueve(const std::vector<Nivel>& p, const Caja& c) {
    std::size_t n = 0;
    while ((c.x1 >> n) - (c.x0 >> n) > 2 ||
           (c.y1 >> n) - (c.y0 >> n) > 2) ++n;
    double lejos = 0;
    for (int y = c.y0 >> n; y <= c.y1 >> n; ++y)
        for (int x = c.x0 >> n; x <= c.x1 >> n; ++x)
            lejos = std::max(lejos, p[n].en(x, y));
    return c.cerca > lejos;
}
// endregion

int main(int argc, char**) {
    std::mt19937 azar{11};
    std::uniform_real_distribution<double> uno{0, 1};
    const auto entero = [&](int hasta) { return static_cast<int>(uno(azar) * hasta); };
    Nivel fondo{LADO, std::vector<double>(LADO * LADO, 1.0)};  // el cielo
    for (int k = 0; k < 60; ++k) {
        const int x = entero(LADO), y = entero(LADO), a = 4 + entero(20), b = 4 + entero(20);
        const double z = 0.2 + 0.6 * uno(azar);
        for (int j = y; j < std::min(y + b, LADO); ++j)
            for (int i = x; i < std::min(x + a, LADO); ++i) {
                double& p = fondo.z[static_cast<std::size_t>(j * LADO + i)];
                p = std::min(p, z);
            }
    }
    const auto maximo = levanta(fondo, [](double a, double b, double c, double d) { return std::max({a, b, c, d}); });
    const auto media = levanta(fondo, [](double a, double b, double c, double d) { return (a + b + c + d) / 4; });

    if (argc == 1) std::println("lo más lejano de cada casilla, con 8 por 8");
    for (int y = 0; argc == 1 && y < 8; ++y) {
        for (int x = 0; x < 8; ++x) std::print("{:5.2f}", maximo[3].en(x, y));
        std::println("");
    }

    constexpr int CAJAS = 100000;
    int ocultas = 0;
    struct Cuenta {
        int bien = 0, borradas = 0;
        void anota(bool quita, bool oculta) { bien += quita && oculta ? 1 : 0, borradas += quita && !oculta ? 1 : 0; }
        void dice(const char* como) const { std::println("{} quita {} y se equivoca en {}", como, bien, borradas); }
    } con_maximo, con_media, por_esquinas, por_nueve;
    for (int k = 0; k < CAJAS; ++k) {
        const int x = entero(LADO), y = entero(LADO);
        const Caja c{x, y, std::min(x + entero(16), LADO - 1), std::min(y + entero(16), LADO - 1), uno(azar)};
        bool oculta = true;
        for (int j = c.y0; j <= c.y1; ++j)
            for (int i = c.x0; i <= c.x1; ++i) oculta = oculta && c.cerca > fondo.en(i, j);
        ocultas += oculta ? 1 : 0;
        con_maximo.anota(tapada(maximo, c), oculta), con_media.anota(tapada(media, c), oculta);
        por_esquinas.anota(tapada(maximo, c, 2), oculta), por_nueve.anota(tapada_por_nueve(maximo, c), oculta);
    }
    if (argc == 1) {
        std::println("\n{} cajas, {} tapadas del todo", CAJAS, ocultas);
        con_maximo.dice("con el máximo"), con_media.dice("con la media");
    } else {
        por_esquinas.dice("un nivel más fino y las cuatro esquinas:"), por_nueve.dice("un nivel más fino y las nueve casillas:");
    }
}
