#include <cstdio>
#include <utility>
#include <vector>

enum { REGLAS_TXT, TABLERO_HPP, TABLERO_CPP, TABLERO_O, PRINCIPAL_CPP, PRINCIPAL_O, FICHAS_SVG, FICHAS_PNG, JUEGO, CUANTOS };
const char* const NOMBRES[]{"reglas.txt",  "tablero.hpp", "tablero.cpp", "tablero.o", "principal.cpp",
                            "principal.o", "fichas.svg",  "fichas.png",  "juego"};
constexpr int NADIE = -1;

int main() {
    // region: camino
    /** Los segundos que tarda en hacerse cada archivo, y para cuáles hace falta. Los números ya están en orden topológico. */
    const int segundos[CUANTOS]{0, 4, 0, 9, 0, 6, 0, 3, 2};
    const std::vector<std::vector<int>> hace_falta_para{
        {TABLERO_HPP}, {TABLERO_O, PRINCIPAL_O}, {TABLERO_O}, {JUEGO}, {PRINCIPAL_O}, {JUEGO}, {FICHAS_PNG}, {JUEGO}, {}};
    std::vector<int> listo(segundos, segundos + CUANTOS), espera_a(CUANTOS, NADIE);
    int todo = 0;
    for (int v = 0; v < CUANTOS; ++v) {
        todo += segundos[v];
        for (const int w : hace_falta_para[v])
            if (listo[v] + segundos[w] > listo[w]) listo[w] = listo[v] + segundos[w], espera_a[w] = v;
    }
    // endregion
    for (int v = 0; v < CUANTOS; ++v)
        if (segundos[v] > 0) std::printf("%-12s tarda %d, y está a los %2d segundos\n", NOMBRES[v], segundos[v], listo[v]);
    std::printf("uno detrás de otro, %d segundos\nlo que manda:", todo);
    for (int v = JUEGO; v != NADIE; v = espera_a[v]) std::printf(" %s%s", NOMBRES[v], espera_a[v] == NADIE ? "\n" : " <-");
}
