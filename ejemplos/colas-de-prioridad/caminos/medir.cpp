#include <cstdio>

#include "caminos.hpp"
#include "cola-fibonacci.hpp"
#include "medir.hpp"

// region: medir
template <class Resuelve>
double ciclos_por_vertice(const Grafo& g, Resuelve resuelve) {
    Cuentas cuentas;
    const std::uint64_t antes = ciclos();
    const std::vector<std::uint32_t> distancia = resuelve(g, cuentas);
    const std::uint64_t gastados = ciclos() - antes;
    usar(distancia.back());
    return double(gastados) / double(g.vertices());
}
// endregion

int main() {
    fijar();
    struct Caso {
        const char* nombre;
        Grafo grafo;
    };
    const Caso casos[] = {{"calles", Grafo::calles(1000, 1959)},
                          {"al-azar-4", Grafo::al_azar(1'000'000, 4, 1959)},
                          {"al-azar-100", Grafo::al_azar(100'000, 100, 1959)}};
    std::printf("bytes por vértice en la cola: con posiciones %zu, Fibonacci %zu\n",
                sizeof(ConPosiciones<2>::Par) + sizeof(std::uint32_t), sizeof(Fibonacci::Nodo) + 1);
    for (int tanda = 0; tanda < 5; ++tanda)
        for (const auto& [nombre, g] : casos) {
            const auto fila = [&](const char* cola, double c) { std::printf("%s %s %.0f\n", nombre, cola, c), std::fflush(stdout); };
            fila("2-hijos", ciclos_por_vertice(g, bajando<ConPosiciones<2>>));
            fila("4-hijos", ciclos_por_vertice(g, bajando<ConPosiciones<4>>));
            fila("repitiendo", ciclos_por_vertice(g, repitiendo));
            fila("fibonacci", ciclos_por_vertice(g, bajando<ColaFibonacci>));
        }
}
