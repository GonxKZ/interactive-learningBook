#include <cstdio>
#include <string>

#include "sufijos.hpp"

int main() {
    const std::string texto = "patata";
    std::printf("letras  ");
    for (const char letra : texto) std::printf("%3c", letra);
    std::printf("    el orden\n");
    const auto sa = doblando(texto, [&](auto k, const Puestos& orden, const Puestos& puesto) {
        std::printf("%6u  ", k);
        for (const auto p : puesto) std::printf("%3u", p);
        std::printf("  ");
        for (const auto i : orden) std::printf("%3u", i);
        std::printf("\n");
    });
    std::printf("\npuesto  final        comparte con el de antes\n");
    const auto lcp = compartidas(texto, sa);
    for (std::size_t p = 0; p < sa.size(); ++p)
        std::printf("%6zu  %-6s en %u %3u\n", p, texto.substr(sa[p]).c_str(), sa[p], lcp[p]);
}
