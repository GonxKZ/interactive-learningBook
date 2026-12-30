#include <cstdio>

#include "red.hpp"

enum { FUENTE, ALTO, BAJO, DESTINO };

/** El camino con más tubos, probándolos todos. */
void el_mas_largo(const Red& red, int v, std::vector<int>& actual, std::vector<bool>& pisado, std::vector<int>& mejor) {
    if (v == DESTINO && actual.size() > mejor.size()) mejor = actual;
    if (v == DESTINO) return;
    pisado[v] = true;
    for (const int t : red.salen[v]) {
        if (red.tubos[t].queda == 0 || pisado[red.tubos[t].a]) continue;
        actual.push_back(t);
        el_mas_largo(red, red.tubos[t].a, actual, pisado, mejor);
        actual.pop_back();
    }
    pisado[v] = false;
}

int main() {
    std::puts("caben      caminos, el más largo   caminos, el más corto");
    for (const int mucho : {10, 1000, 100'000}) {
        int veces[2] = {};
        for (const bool corto : {false, true}) {
            // region: red-mala
            Red red(4);
            red.tender(FUENTE, ALTO, mucho), red.tender(FUENTE, BAJO, mucho);
            red.tender(ALTO, BAJO, 1);
            red.tender(ALTO, DESTINO, mucho), red.tender(BAJO, DESTINO, mucho);
            // endregion
            for (;; ++veces[corto]) {
                std::vector<int> camino, actual;
                std::vector<bool> pisado(4);
                if (corto) camino = camino_corto(red, FUENTE, DESTINO);
                else el_mas_largo(red, FUENTE, actual, pisado, camino);
                if (camino.empty()) break;
                int cabe = std::numeric_limits<int>::max();
                for (const int t : camino) cabe = std::min(cabe, red.tubos[t].queda);
                for (const int t : camino) red.empujar(t, cabe);
            }
        }
        std::printf("%6d  %22d  %22d\n", mucho, veces[0], veces[1]);
    }
}
