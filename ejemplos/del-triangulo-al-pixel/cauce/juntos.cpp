// Una malla de triángulos pegados, y cuántas veces se pinta cada píxel.
#include <print>
#include <random>
#include <string>
#include <vector>

#include "raster.hpp"

constexpr int ANCHO = 28, ALTO = 10;

// region: malla
using Malla = std::vector<std::array<Esquina, 3>>;

// Un rectángulo partido por la diagonal. Todo cae en centros de píxel.
Malla rectangulo() {
    const auto centro = [](int c, int f) {
        return Esquina{c * 256 + 128, f * 256 + 128, 0, 1};
    };
    const Esquina a = centro(2, 1), b = centro(18, 1);
    const Esquina c = centro(18, 9), d = centro(2, 9);
    return {{a, b, c}, {a, c, d}};
}
// endregion

// Una rejilla con los cruces movidos al azar, en 1/4 de píxel.
Malla rejilla(int lados, int tamano, unsigned semilla) {
    std::mt19937 azar(semilla);
    std::vector<Esquina> cruces;
    for (int f = 0; f <= lados; ++f)
        for (int c = 0; c <= lados; ++c) {
            const bool borde = f == 0 || c == 0 || f == lados || c == lados;
            const auto mueve = [&] { return borde ? 0 : (std::int64_t(azar() % 13) - 6) * 64; };
            const std::int64_t dx = mueve(), dy = mueve();
            cruces.push_back({c * tamano * 256 + dx, f * tamano * 256 + dy, 0, 1});
        }
    Malla m;
    for (int f = 0; f < lados; ++f)
        for (int c = 0; c < lados; ++c) {
            const auto en = [&](int cc, int ff) { return cruces[std::size_t(ff * (lados + 1) + cc)]; };
            const Esquina a = en(c, f), b = en(c + 1, f), d = en(c, f + 1), e = en(c + 1, f + 1);
            m.push_back({a, b, e});
            m.push_back({a, e, d});
        }
    return m;
}

std::vector<int> contar(const Malla& malla, Regla regla, int ancho, int alto) {
    std::vector<int> veces(std::size_t(ancho * alto));
    for (const auto& t : malla)
        rellenar(t, ancho, alto, [&](const Trozo& p) { ++veces[std::size_t(p.fila * ancho + p.columna)]; }, regla);
    return veces;
}

int main() {
    const std::vector<std::pair<Regla, std::string>> reglas{
        {Regla::Los_dos, "de los dos"}, {Regla::Nadie, "de nadie"}, {Regla::Una, "de uno"}};
    std::array<std::string, ALTO> filas;
    for (const auto& [regla, nombre] : reglas) {
        const std::vector<int> veces = contar(rectangulo(), regla, ANCHO, ALTO);
        for (int f = 0; f < ALTO; ++f) {
            for (int k = 1; k < 20; ++k) {
                const int n = veces[std::size_t((ALTO - 1 - f) * ANCHO + k)];
                filas[std::size_t(f)] += n == 0 ? '.' : char('0' + n);
            }
            filas[std::size_t(f)] += "  ";
        }
    }
    std::println("{:<21}{:<21}{}", "de los dos", "de nadie", "de uno");
    for (const std::string& f : filas) std::println("{}", f.substr(0, f.find_last_not_of(' ') + 1));

    constexpr int LADOS = 100, TAMANO = 6, PANTALLA = LADOS * TAMANO;
    const Malla grande = rejilla(LADOS, TAMANO, 7);
    std::println("\n{} triángulos pegados, {} píxeles", grande.size(), PANTALLA * PANTALLA);
    for (const auto& [regla, nombre] : reglas) {
        int huecos = 0, repetidos = 0;
        for (int n : contar(grande, regla, PANTALLA, PANTALLA)) huecos += n == 0, repetidos += n > 1;
        std::println("{:<11}{:>6} huecos {:>6} repetidos", nombre, huecos, repetidos);
    }
}
