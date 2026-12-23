#pragma once
#include "red.hpp"

struct Cuenta {
    int total = 0, recorridos = 0;
    long long mirados = 0;
};

// region: niveles
/** A cuántos tubos de la fuente está cada nudo, por donde aún cabe algo. */
inline std::vector<int> niveles(const Red& red, int fuente, long long& mirados) {
    std::vector<int> nivel(red.salen.size(), -1), cola{fuente};
    nivel[fuente] = 0;
    for (std::size_t sale = 0; sale < cola.size(); ++sale)
        for (const int t : red.salen[cola[sale]]) {
            const auto [w, queda] = red.tubos[t];
            ++mirados;
            if (queda > 0 && nivel[w] == -1) nivel[w] = nivel[cola[sale]] + 1, cola.push_back(w);
        }
    return nivel;
}
// endregion

// region: bajar
/** Empuja por un camino que baje un nivel en cada tubo. Los que ya no llevan a ninguna parte no se vuelven a mirar. */
inline int bajar(Red& red, const std::vector<int>& nivel, std::vector<std::size_t>& por_cual, int v, int destino, int cabe,
                 long long& mirados) {
    if (v == destino) return cabe;
    for (std::size_t& i = por_cual[v]; i < red.salen[v].size(); ++i) {
        const int t = red.salen[v][i];
        const auto [w, queda] = red.tubos[t];
        ++mirados;
        if (queda == 0 || nivel[w] != nivel[v] + 1) continue;
        const int pasa = bajar(red, nivel, por_cual, w, destino, std::min(cabe, queda), mirados);
        if (pasa > 0) return red.empujar(t, pasa), pasa;
    }
    return 0;
}
// endregion

// region: dinic
/** Con `uno_solo`, un camino por recorrido, que es lo que hace el de Edmonds y Karp. */
inline Cuenta flujo(Red& red, int fuente, int destino, bool uno_solo = false) {
    Cuenta cuenta;
    for (;;) {
        const std::vector<int> nivel = niveles(red, fuente, cuenta.mirados);
        if (nivel[destino] == -1) return cuenta;
        ++cuenta.recorridos;
        std::vector<std::size_t> por_cual(red.salen.size());
        while (const int pasa = bajar(red, nivel, por_cual, fuente, destino, std::numeric_limits<int>::max(), cuenta.mirados)) {
            cuenta.total += pasa;
            if (uno_solo) break;
        }
    }
}
// endregion
