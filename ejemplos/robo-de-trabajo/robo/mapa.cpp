#include <array>
#include <print>
#include <string>
#include <vector>

#include "dibujo.h"
#include "equipo.h"

constexpr int alto_de_letra = 32, ancho_de_letra = 8;
std::vector<std::string> mapa(lado / alto_de_letra,
                              std::string(lado / ancho_de_letra, ' '));
std::array<long, 8> suyas{};  // las vueltas que ha dado cada uno

// region: dibuja
void dibuja(Equipo<>& equipo, int desde, int hasta) {
    if (hasta - desde == 1) {
        const int fila = desde / (lado / ancho_de_letra);
        const int letra = desde % (lado / ancho_de_letra);
        long suma = 0;
        for (int f = 0; f < alto_de_letra; ++f)
            suma += pinta(fila * alto_de_letra + f, letra * ancho_de_letra,
                          (letra + 1) * ancho_de_letra);
        mapa[static_cast<std::size_t>(fila)]
            [static_cast<std::size_t>(letra)] =
                static_cast<char>('0' + Equipo<>::quien());
        suyas[static_cast<std::size_t>(Equipo<>::quien())] += suma;
        return;
    }
    const int medio = desde + (hasta - desde) / 2;
    equipo.las_dos([&] { dibuja(equipo, desde, medio); },
                   [&] { dibuja(equipo, medio, hasta); });
}
// endregion

int main() {
    Equipo<> equipo(8);
    const int trozos = static_cast<int>(mapa.size() * mapa[0].size());
    dibuja(equipo, 0, trozos);
    for (const auto& fila : mapa) std::println("{}", fila);
    std::println("\n{} trozos, {} robos", trozos, equipo.robos());
    long total = 0;
    for (long s : suyas) total += s;
    std::print("vueltas de cada uno");
    for (long s : suyas) std::print("{:>5} %", 100 * s / total);
    std::println();
}
