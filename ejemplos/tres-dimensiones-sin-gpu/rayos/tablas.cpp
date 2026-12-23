#include <algorithm>
#include <array>
#include <cmath>
#include <iostream>
#include <string>
#include <string_view>

using namespace std::string_view_literals;

constexpr std::array mapa{
    "################"sv, "#......#.......#"sv, "#......#.......#"sv,
    "#..............#"sv, "#......#...##..#"sv, "####.###...##..#"sv,
    "#......#.......#"sv, "#......#.......#"sv, "#..##..#.....#.#"sv,
    "#..............#"sv, "################"sv};
constexpr int ANCHO = 64, ALTO = 20;

constexpr double PARED = 1.7;  // lo que mide de alto, en casillas

struct Choque {
    double corte;  // de 0 a 1, en qué parte de la cara ha dado
    double distancia;  // a lo largo del rayo
    bool de_lado;      // la pared mira al este o al oeste
    int casillas;
};

// Anda por la rejilla desde (x, y) hasta la primera casilla con pared.
Choque lanzar(double x, double y, double dx, double dy) {
    int cx = int(x), cy = int(y);
    int px = dx < 0 ? -1 : 1, py = dy < 0 ? -1 : 1;
    double paso_x = std::abs(1 / dx), paso_y = std::abs(1 / dy);
    double tx = (dx < 0 ? x - cx : cx + 1 - x) * paso_x;
    double ty = (dy < 0 ? y - cy : cy + 1 - y) * paso_y;
    for (int n = 1;; n++) {
        bool de_lado = tx < ty;
        double t = de_lado ? tx : ty;
        if (de_lado) { cx += px; tx += paso_x; }
        else         { cy += py; ty += paso_y; }
        // region: corte
        if (mapa[cy][cx] == '#') {
            double p = de_lado ? y + t * dy : x + t * dx;
            return {p - std::floor(p), t, de_lado, n};
        }
        // endregion
    }
}

int main(int argc, char *argv[]) {
    bool ojo_de_pez = argc > 1 && argv[1] == "sin-corregir"sv;
    const double x = 9.2, y = 3.4, mirada = 0, campo = 1.4;
    std::array<std::string, ALTO> pantalla;
    pantalla.fill(std::string(ANCHO, ' '));
    int casillas = 0;

    const double plano = (ANCHO / 2) / std::tan(campo / 2);
    for (int c = 0; c < ANCHO; c++) {
        double giro = std::atan((c + 0.5 - ANCHO / 2) / plano);
        double a = mirada + giro;
        Choque k = lanzar(x, y, std::cos(a), std::sin(a));
        double z = ojo_de_pez ? k.distancia
                              : k.distancia * std::cos(giro);
        // Entre 2, porque una letra es el doble de alta que de ancha.
        int alto = std::min(ALTO, int(PARED * plano / z / 2 + 0.5));
        int arriba = (ALTO - alto) / 2;
        for (int f = 0; f < alto; f++)
            pantalla[arriba + f][c] = int(k.corte * 4) % 2 ? ':' : '#';
        casillas += k.casillas;
    }

    for (const auto &fila : pantalla) std::cout << fila << "|\n";
    std::cout << ANCHO << " rayos, " << casillas << " casillas\n";
}
