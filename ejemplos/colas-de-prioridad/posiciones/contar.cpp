#include <cstdio>

#include "caminos.hpp"

static void probar(const char* nombre, const Grafo& g) {
    Cuentas a, b;
    const auto una = bajando<ConPosiciones<2>>(g, a);
    const auto otra = repitiendo(g, b);
    std::printf("%-22s %8zu %9zu %9zu %9zu %9zu%s\n", nombre, g.vertices(), g.aristas(), a.sacados, a.bajadas, b.sobran,
                una == otra ? "" : "  MAL");
}

int main() {
    std::printf("                                              con posiciones     repitiendo\n");
    std::printf("grafo                  vértices   aristas    salen   bajadas    sobran\n");
    probar("calles", Grafo::calles(300, 1959));
    probar("al azar, 3 salidas", Grafo::al_azar(100'000, 3, 1959));
    probar("al azar, 30 salidas", Grafo::al_azar(100'000, 30, 1959));
    probar("al azar, 100 salidas", Grafo::al_azar(20'000, 100, 1959));
}
