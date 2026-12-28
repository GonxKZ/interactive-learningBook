#include <cstdio>
#include <functional>
#include <random>
#include <string>

#include "buscar.hpp"

int main() {
    std::mt19937 azar(1977);
    const auto entre = [&](int a, int b) { return std::uniform_int_distribution(a, b)(azar); };
    const auto palabra = [&](int largo, int letras) {
        std::string s(static_cast<std::size_t>(largo), 'a');
        for (char& c : s) c = static_cast<char>('a' + entre(0, letras - 1));
        return s;
    };
    int distintas = 0, encontradas = 0;
    constexpr int VECES = 200'000;
    for (int vez = 0; vez < VECES; ++vez) {
        const int letras = entre(1, 4);
        const std::string texto = palabra(entre(0, 400), letras), patron = palabra(entre(1, 12), letras);
        const std::string_view t = texto;
        const std::size_t bueno = t.find(patron);
        encontradas += bueno != nada;
        for (const std::size_t suyo : {ingenua(t, patron), kmp(t, patron), kmp_con_bucle(t, patron),
                                       horspool(t, patron), rabin_karp(t, patron, 1'000'003),
                                       filtro(t, patron), mixta(t, patron)})
            distintas += suyo != bueno;
    }
    std::printf("%d búsquedas al azar, %d con el patrón dentro\n", VECES, encontradas);
    std::printf("respuestas distintas de las de find: %d\n", distintas);
}
