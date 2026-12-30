#include <algorithm>
#include <cstdio>
#include <random>
#include <string>
#include <vector>

#include "fm.hpp"
#include "reloj.hpp"

int main(int, char** argumentos) {
    const int mayor = std::stoi(argumentos[1]);
    std::mt19937 azar(9);
    std::printf("%10s %17s %17s\n", "", "array de sufijos", "índice FM");
    std::printf("%10s %8s %8s %8s %8s\n", "letras", "KB", "ciclos", "KB", "ciclos");
    for (int doble = 14; doble <= mayor; doble += 2) {
        std::string texto(std::size_t{1} << doble, ' ');
        for (char& c : texto) c = LETRAS[azar() % 4];
        const auto sa = doblando(texto);
        const Indice indice(texto, sa);

        // Cada vez, mil patrones nuevos, para que no los tenga ya la caché.
        double con_array = 1e18, con_indice = 1e18;
        std::vector<std::string> patrones(1'000);
        for (int vez = 0; vez < 300; ++vez) {
            for (auto& p : patrones) p = texto.substr(azar() % (texto.size() - 20), 20);
            std::size_t unas = 0, otras = 0;
            const auto uno = [&] {
                for (const auto& p : patrones) unas += busca(texto, sa, p).size();
            };
            const auto otro = [&] {
                for (const auto& p : patrones) {
                    const auto [desde, hasta] = indice.busca(p);
                    otras += hasta - desde;
                }
            };
            con_array = std::min(con_array, ciclos(uno));
            for (auto& p : patrones) p = texto.substr(azar() % (texto.size() - 20), 20);
            con_indice = std::min(con_indice, ciclos(otro));
            if (unas < 1'000 || otras < 1'000) return 1;
        }
        std::printf("%10zu %8zu %8.0f %8zu %8.0f\n", texto.size(), texto.size() * 5 / 1024, con_array / 1'000,
                    indice.bytes_para_contar() / 1024, con_indice / 1'000);
    }
}
