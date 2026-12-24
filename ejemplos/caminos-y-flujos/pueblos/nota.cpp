#include <cstdio>

#include "mapa.hpp"

enum class Problema { ARBOL, CAMINO };

struct Resultado {
    std::vector<int> por, km_del_tramo;
    std::size_t mas_guardadas = 0;
};

// region: nota
/** Los dos problemas de la nota. De cada pueblo de B se guarda una sola rama, la mejor hasta ahora. */
Resultado nota(Problema cual, int origen) {
    const auto de = vecinos();
    std::vector<int> por(CUANTOS, NADIE), largo(CUANTOS), clave(CUANTOS, NUNCA);
    std::vector<bool> en_a(CUANTOS);
    std::size_t mas_guardadas = 0;
    clave[origen] = 0;
    for (int v = origen; v != NADIE;) {
        en_a[v] = true;
        for (const auto& [w, km] : de[v]) {
            const int nueva = cual == Problema::ARBOL ? km : clave[v] + km;
            if (!en_a[w] && nueva < clave[w]) clave[w] = nueva, por[w] = v, largo[w] = km;
        }
        std::size_t guardadas = 0;
        v = NADIE;
        for (int u = 0; u < CUANTOS; ++u) {
            guardadas += por[u] != NADIE;
            if (!en_a[u] && por[u] != NADIE && (v == NADIE || clave[u] < clave[v])) v = u;
        }
        mas_guardadas = std::max(mas_guardadas, guardadas);
    }
    return {por, largo, mas_guardadas};
}
// endregion

int main() {
    for (const Problema cual : {Problema::ARBOL, Problema::CAMINO}) {
        const Resultado r = nota(cual, HAYA);
        int total = 0;
        std::puts(cual == Problema::ARBOL ? "problema 1, la red más corta" : "\nproblema 2, los caminos desde Haya");
        for (int v = 0; v < CUANTOS; ++v) {
            if (v == HAYA) continue;
            int desde_haya = 0;
            for (int u = v; u != HAYA; u = r.por[u]) desde_haya += r.km_del_tramo[u];
            total += r.km_del_tramo[v];
            std::printf("%-6s  por %-6s  %2d km de tramo, %2d hasta Haya\n", NOMBRES[v], NOMBRES[r.por[v]],
                        r.km_del_tramo[v], desde_haya);
        }
        std::printf("%d km de red, y %zu ramas guardadas de %zu\n", total, r.mas_guardadas, TRAMOS.size());
    }
}
