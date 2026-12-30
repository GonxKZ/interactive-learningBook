#pragma once
#include <algorithm>
#include <limits>
#include <vector>

// region: red
struct Tubo {
    int a, queda;
};

/** El tubo 2k es uno de los que hay, y el 2k + 1 es el mismo al revés, que al principio no deja pasar nada. */
struct Red {
    std::vector<Tubo> tubos;
    std::vector<std::vector<int>> salen;

    explicit Red(int nudos) : salen(static_cast<std::size_t>(nudos)) {}
    void tender(int de, int a, int cabe) {
        salen[de].push_back(static_cast<int>(tubos.size())), tubos.push_back({a, cabe});
        salen[a].push_back(static_cast<int>(tubos.size())), tubos.push_back({de, 0});
    }
    void empujar(int tubo, int cuanto) { tubos[tubo].queda -= cuanto, tubos[tubo ^ 1].queda += cuanto; }
};
// endregion

// region: camino
/** El camino con menos tubos por el que aún cabe algo. Vacío si no se llega. */
inline std::vector<int> camino_corto(const Red& red, int fuente, int destino) {
    std::vector<int> por(red.salen.size(), -1), cola{fuente};
    for (std::size_t sale = 0; sale < cola.size() && por[destino] == -1; ++sale)
        for (const int t : red.salen[cola[sale]]) {
            const int w = red.tubos[t].a;
            if (red.tubos[t].queda > 0 && w != fuente && por[w] == -1) por[w] = t, cola.push_back(w);
        }
    std::vector<int> camino;
    for (int v = destino; por[v] != -1; v = red.tubos[por[v] ^ 1].a) camino.insert(camino.begin(), por[v]);
    return camino;
}
// endregion
