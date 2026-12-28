#include <cstdio>
#include <fstream>
#include <iterator>
#include <random>
#include <string>

#include "reloj.hpp"
#include "sufijos.hpp"

int main() {
    std::ifstream archivo("libro.txt", std::ios::binary);
    const std::string libro{std::istreambuf_iterator<char>(archivo), {}};
    std::mt19937 azar(4);
    std::string bases(libro.size(), ' ');
    for (char& c : bases) c = "ACGT"[azar() % 4];
    const std::string medio = libro.substr(0, libro.size() / 2);

    std::printf("%zu letras              comparando    doblando  rondas\n", libro.size());
    for (const auto& [nombre, texto] : {std::pair{"4 letras al azar", bases},
                                        {"este libro", libro},
                                        {"medio libro, dos veces", medio + medio},
                                        {"todo aes", std::string(libro.size(), 'a')}}) {
        Puestos sa;
        const double una = la_mejor(3, [&] { sa = comparando(texto); });
        const double otra = la_mejor(3, [&] { sa = doblando(texto); });
        int rondas = 0;
        doblando(texto, [&](auto, const auto&, const auto&) { ++rondas; });
        std::printf("%-22s %10.1f ms %8.1f ms %7d\n", nombre, una / 1e6, otra / 1e6, rondas);
    }
}
