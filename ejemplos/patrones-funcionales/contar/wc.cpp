#include <cstdlib>
#include <print>
#include <string>

#include "recorridos.hpp"

int main(int, char** argv) {
    // Un texto con palabras de una a nueve letras y líneas de unas diez.
    std::string texto;
    unsigned azar = 2026;
    const auto dado = [&](unsigned n) {
        azar = azar * 1664525U + 1013904223U;
        return (azar >> 16) % n;
    };
    while (texto.size() < 1'000'000) {
        texto.append(1 + dado(9), static_cast<char>('a' + dado(26)));
        texto += dado(10) == 0 ? '\n' : ' ';
    }
    const auto vueltas = std::atoi(argv[2]);
    Cuentas n;
    for (int v = 0; v < vueltas; ++v)
        n = argv[1][0] == 'a'   ? a_mano(texto)
            : argv[1][0] == 't' ? tres_vueltas(texto)
                                : de_una_vez(texto);
    std::println("{} {} {}", n.lineas, n.palabras, n.letras);
}
