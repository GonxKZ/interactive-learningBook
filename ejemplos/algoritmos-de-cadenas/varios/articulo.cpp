#include <cstdio>
#include <string>

#include "aho_corasick.hpp"

int main() {
    const std::vector<std::string_view> palabras = {"abcab", "ababc", "bcac", "bbc"};
    const AhoCorasick juntas(palabras);
    std::printf("%zu nodos sin contar la raíz\n", juntas.nodos.size() - 1);

    // El camino desde la raíz hasta cada nodo, que es lo que se lleva leído al llegar.
    std::vector<std::string> camino(juntas.nodos.size());
    for (const std::string_view palabra : palabras) {
        int aqui = 0;
        for (std::size_t i = 0; i < palabra.size(); ++i) {
            aqui = juntas.nodos[aqui].hijo[static_cast<unsigned char>(palabra[i])];
            camino[aqui] = palabra.substr(0, i + 1);
        }
    }
    for (std::size_t n = 1; n < juntas.nodos.size(); ++n)
        if (const int fallo = juntas.nodos[n].fallo; fallo != 0)
            std::printf("  de %-6s se cae a %s\n", camino[n].c_str(), camino[fallo].c_str());

    const std::string texto = "ababcacbbcab";
    juntas.busca(texto, [&](int cual, std::size_t acaba) {
        const std::string_view palabra = palabras[cual];
        std::printf("%s\n%*s%s\n", texto.c_str(), static_cast<int>(acaba - palabra.size()), "",
                    std::string(palabra).c_str());
    });
}
