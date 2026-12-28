#include <algorithm>
#include <cstdio>
#include <random>
#include <string>

#include "fm.hpp"

int main() {
    std::mt19937 azar(8);
    const auto entre = [&](int a, int b) { return a + static_cast<int>(azar() % static_cast<unsigned>(b - a + 1)); };
    long busquedas = 0, cuentas_mal = 0, sitios = 0, sitios_mal = 0;
    for (int vez = 0; vez < 5'000; ++vez) {
        const int letras = entre(1, 4);
        const auto al_azar = [&](int mide) {
            std::string sale(static_cast<std::size_t>(mide), ' ');
            for (char& c : sale) c = LETRAS[static_cast<std::size_t>(entre(0, letras - 1))];
            return sale;
        };
        const std::string texto = al_azar(entre(1, 700));
        const auto sa = doblando(texto);
        const Indice indice(texto, sa);
        for (int otra = 0; otra < 40; ++otra, ++busquedas) {
            const std::string patron = al_azar(entre(1, 6));
            const auto [desde, hasta] = indice.busca(patron);
            cuentas_mal += hasta - desde != busca(texto, sa, patron).size();
            for (std::size_t fila = desde; fila < hasta; ++fila, ++sitios)
                sitios_mal += indice.empieza(fila) != sa[fila - 1];
        }
    }
    std::printf("%ld búsquedas, mal contadas %ld\n", busquedas, cuentas_mal);
    std::printf("%ld apariciones, mal situadas %ld\n", sitios, sitios_mal);
}
