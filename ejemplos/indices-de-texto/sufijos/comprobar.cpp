#include <cstdio>
#include <random>
#include <string>

#include "sufijos.hpp"

int main() {
    std::mt19937 azar(3);
    const auto entre = [&](int a, int b) { return a + static_cast<int>(azar() % static_cast<unsigned>(b - a + 1)); };
    long textos = 0, ordenes = 0, compartidas_mal = 0, busquedas = 0, busquedas_mal = 0;
    for (; textos < 50'000; ++textos) {
        std::string texto(static_cast<std::size_t>(entre(1, 60)), ' ');
        const int letras = entre(1, 4);
        for (char& c : texto) c = static_cast<char>('a' + entre(0, letras - 1));
        const auto sa = doblando(texto);
        ordenes += sa != comparando(texto);
        const auto lcp = compartidas(texto, sa);
        for (std::size_t p = 1; p < sa.size(); ++p) {
            const auto a = std::string_view(texto).substr(sa[p - 1]), b = std::string_view(texto).substr(sa[p]);
            const auto [x, y] = std::mismatch(a.begin(), a.end(), b.begin(), b.end());
            compartidas_mal += x - a.begin() != lcp[p];
        }
        for (int vez = 0; vez < 4; ++vez, ++busquedas) {
            std::string patron(static_cast<std::size_t>(entre(1, 5)), ' ');
            for (char& c : patron) c = static_cast<char>('a' + entre(0, letras - 1));
            std::size_t hay = 0;
            for (std::size_t i = 0; i + patron.size() <= texto.size(); ++i) hay += texto.compare(i, patron.size(), patron) == 0;
            busquedas_mal += busca(texto, sa, patron).size() != hay;
        }
    }
    std::printf("%ld textos al azar\n", textos);
    std::printf("órdenes distintos entre las dos maneras: %ld\n", ordenes);
    std::printf("letras compartidas mal contadas: %ld\n", compartidas_mal);
    std::printf("%ld búsquedas, mal %ld\n", busquedas, busquedas_mal);
}
