#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iterator>
#include <random>
#include <set>
#include <string>

#include "aho_corasick.hpp"
#include "reloj.hpp"

// Las palabras del libro que tienen seis letras o más, sin repetir y en desorden.
std::vector<std::string_view> palabras_de(std::string_view libro) {
    std::set<std::string_view> distintas;
    for (std::size_t desde = 0; desde < libro.size();) {
        const std::size_t hasta = std::min(libro.find_first_of(" .,;:()¿?«»\n", desde), libro.size());
        if (hasta - desde >= 6) distintas.insert(libro.substr(desde, hasta - desde));
        desde = hasta + 1;
    }
    std::vector<std::string_view> todas(distintas.begin(), distintas.end());
    std::ranges::shuffle(todas, std::mt19937(1975));
    return todas;
}

int main() {
    std::ifstream archivo("libro.txt");
    const std::string libro{std::istreambuf_iterator<char>(archivo), {}};
    const std::vector<std::string_view> todas = palabras_de(libro);
    const double letras = static_cast<double>(libro.size());
    std::puts("ciclos por cada letra del texto");
    std::puts("palabras  aparecen  una a una  juntas     nodos");
    for (const std::size_t cuantas : {1, 10, 30, 100, 1000}) {
        const std::vector<std::string_view> palabras(todas.begin(), todas.begin() + cuantas);
        const AhoCorasick juntas(palabras);
        long sueltas = 0, de_golpe = 0;
        const double una_a_una = la_mejor(5, [&] {
            sueltas = 0;
            for (const std::string_view palabra : palabras)
                for (std::size_t i = 0; (i = std::string_view(libro).find(palabra, i)) != libro.npos; ++i)
                    ++sueltas;
        });
        const double todas_a_la_vez = la_mejor(20, [&] {
            de_golpe = 0;
            juntas.busca(libro, [&](int, std::size_t) { ++de_golpe; });
        });
        if (sueltas != de_golpe) return EXIT_FAILURE;
        const double ciclo = un_ciclo();
        std::printf("%8zu%10ld%11.1f%8.1f%10zu\n", cuantas, sueltas, una_a_una / letras / ciclo,
                    todas_a_la_vez / letras / ciclo, juntas.nodos.size());
    }
}
