#pragma once
#include <utility>

#include "dinic.hpp"

// region: emparejar
/** `puede[i]` son los turnos que puede hacer la persona i. Devuelve el que le toca a cada una, o -1. */
inline std::vector<int> emparejar(const std::vector<std::vector<int>>& puede, int turnos) {
    const int personas = static_cast<int>(puede.size()), fuente = personas + turnos, destino = fuente + 1;
    Red red(destino + 1);
    for (int i = 0; i < personas; ++i) red.tender(fuente, i, 1);
    for (int j = 0; j < turnos; ++j) red.tender(personas + j, destino, 1);
    for (int i = 0; i < personas; ++i)
        for (const int j : puede[i]) red.tender(i, personas + j, 1);
    flujo(red, fuente, destino);

    std::vector<int> toca(puede.size(), -1);
    for (int i = 0; i < personas; ++i)
        for (const int t : red.salen[i])
            if (t % 2 == 0 && red.tubos[t].queda == 0) toca[i] = red.tubos[t].a - personas;
    return toca;
}
// endregion
