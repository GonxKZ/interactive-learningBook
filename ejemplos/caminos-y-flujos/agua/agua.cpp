#include <cstdio>
#include <string>

#include "red.hpp"

enum { PRESA, ARCO, BALSA, CANAL, DIQUE, VILLA, CUANTOS };
const char* const NOMBRES[]{"Presa", "Arco", "Balsa", "Canal", "Dique", "Villa"};

int main() {
    // region: tubos
    /** De dónde, a dónde y cuántos litros por segundo caben. */
    Red red(CUANTOS);
    red.tender(PRESA, ARCO, 4), red.tender(PRESA, CANAL, 3);
    red.tender(ARCO, DIQUE, 4), red.tender(ARCO, BALSA, 3);
    red.tender(CANAL, DIQUE, 3), red.tender(BALSA, DIQUE, 2);
    red.tender(DIQUE, VILLA, 3), red.tender(BALSA, VILLA, 4);
    // endregion
    const std::vector<Tubo> nuevos = red.tubos;

    // region: aumentar
    int total = 0;
    for (std::vector<int> camino; !(camino = camino_corto(red, PRESA, VILLA)).empty();) {
        int cabe = std::numeric_limits<int>::max();
        for (const int t : camino) cabe = std::min(cabe, red.tubos[t].queda);
        std::string dibujo = NOMBRES[PRESA];
        for (const int t : camino) {
            dibujo += std::string(t % 2 == 0 ? " -> " : " <- ") + NOMBRES[red.tubos[t].a];
            red.empujar(t, cabe);
        }
        total += cabe;
        std::printf("%d por %s\n", cabe, dibujo.c_str());
    }
    // endregion
    std::printf("en total, %d\n\n", total);

    // region: corte
    std::vector<bool> llega(CUANTOS);
    std::vector<int> cola{PRESA};
    llega[PRESA] = true;
    for (std::size_t sale = 0; sale < cola.size(); ++sale)
        for (const int t : red.salen[cola[sale]])
            if (red.tubos[t].queda > 0 && !llega[red.tubos[t].a]) llega[red.tubos[t].a] = true, cola.push_back(red.tubos[t].a);
    int cruzan = 0;
    for (int t = 0; t < static_cast<int>(nuevos.size()); t += 2) {
        const int de = nuevos[t + 1].a, a = nuevos[t].a, pasa = red.tubos[t + 1].queda;
        const bool sale = llega[de] && !llega[a], vuelve = !llega[de] && llega[a];
        if (sale) cruzan += nuevos[t].queda;
        std::printf("%-6s -> %-6s  lleva %d de %d%s\n", NOMBRES[de], NOMBRES[a], pasa, nuevos[t].queda,
                    sale ? "  cruza, y va lleno" : vuelve ? "  vuelve, y va vacío" : "");
    }
    // endregion
    std::printf("desde la presa aún se llega a:");
    for (int v = 0; v < CUANTOS; ++v)
        if (llega[v] && v != PRESA) std::printf(" %s", NOMBRES[v]);
    std::printf("\npor los que cruzan caben %d\n", cruzan);
}
