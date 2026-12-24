#include <algorithm>
#include <cstdio>
#include <random>
#include <string>

#include "fm.hpp"
#include "reloj.hpp"

int main() {
    std::mt19937 azar(12);
    std::string texto(std::size_t{1} << 22, ' ');
    for (char& c : texto) c = LETRAS[azar() % 4];
    const auto sa = doblando(texto);
    const Indice indice(texto, sa);
    const auto por_letra = [&](std::size_t bytes) { return 8.0 * static_cast<double>(bytes) / static_cast<double>(texto.size()); };
    std::printf("bits por letra\n");
    std::printf("  el texto, a byte por letra   %5.2f\n", 8.0);
    std::printf("  el array de sufijos          %5.2f\n", por_letra(sa.size() * 4));
    std::printf("  el índice, para contar       %5.2f\n", por_letra(indice.bytes_para_contar()));
    std::printf("  y para decir dónde           %5.2f\n", por_letra(indice.bytes_para_situar()));

    const std::string patron = "GATTACA";
    const auto [desde, hasta] = indice.busca(patron);
    std::size_t suma = 0, buena = 0;
    for (const auto i : busca(texto, sa, patron)) buena += i;
    double contar = 1e18, situar = 1e18;
    for (int vez = 0; vez < 300; ++vez) {
        contar = std::min(contar, ciclos([&] {
                              for (int otra = 0; otra < 100; ++otra) usa(indice.busca(patron).first);
                          }) / 100);
        suma = 0;
        situar = std::min(situar, ciclos([&] {
                              for (std::size_t fila = desde; fila < hasta; ++fila) suma += indice.empieza(fila);
                          }));
        if (suma != buena) return 1;
    }
    const double veces = static_cast<double>(hasta - desde);
    std::printf("\n%s sale %zu veces\n", patron.c_str(), hasta - desde);
    std::printf("contarlas cuesta       %7.0f ciclos en total\n", contar);
    std::printf("decir dónde está cada una %4.0f ciclos\n", situar / veces);
}
