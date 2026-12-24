#include <cstdio>

#include "parejas.hpp"

int main() {
    // region: turnos
    const char* const PERSONAS[]{"Ana", "Bea", "Ciro", "Dora", "Eloy"};
    const char* const DIAS[]{"lunes", "martes", "miércoles", "jueves", "viernes"};
    const std::vector<std::vector<int>> puede{{0, 1}, {1, 2, 4}, {0, 1}, {3, 4}, {0, 1}};
    // endregion
    const std::vector<int> toca = emparejar(puede, 5);
    for (std::size_t i = 0; i < puede.size(); ++i)
        std::printf("%-5s %s\n", PERSONAS[i], toca[i] == -1 ? "sin turno" : DIAS[toca[i]]);

    // region: por-que
    /** Desde quien se queda sin turno, a sus días, de cada día a quien lo tiene, y así. Es el lado de la fuente del corte. */
    std::vector<bool> persona(5), dia(5);
    std::vector<std::size_t> cola;
    for (std::size_t i = 0; i < 5; ++i)
        if (toca[i] == -1) persona[i] = true, cola.push_back(i);
    for (std::size_t sale = 0; sale < cola.size(); ++sale)
        for (const int j : puede[cola[sale]]) {
            dia[j] = true;
            for (std::size_t i = 0; i < 5; ++i)
                if (toca[i] == j && !persona[i]) persona[i] = true, cola.push_back(i);
        }
    // endregion
    std::printf("\nno hay más porque");
    for (std::size_t i = 0; i < 5; ++i)
        if (persona[i]) std::printf(" %s", PERSONAS[i]);
    std::printf(" solo pueden");
    for (std::size_t j = 0; j < 5; ++j)
        if (dia[j]) std::printf(" %s", DIAS[j]);
    std::puts("");
}
