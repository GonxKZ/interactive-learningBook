#include <algorithm>
#include <print>
#include <random>
#include <vector>
#include "medir.hpp"

// region: nodo
struct alignas(64) Nodo {
    Nodo* siguiente;
};
// endregion

// region: enlazar
// Una sola vuelta que pasa por todos los nodos en un orden al azar.
void enlazar(std::vector<Nodo>& nodos, std::mt19937_64& azar) {
    std::vector<Nodo*> orden;
    for (Nodo& nodo : nodos) orden.push_back(&nodo);
    std::ranges::shuffle(orden, azar);
    for (std::size_t i = 0; i < orden.size(); ++i)
        orden[i]->siguiente = orden[(i + 1) % orden.size()];
}
// endregion

int main() {
    fijar();
    std::mt19937_64 azar(3);
    for (std::size_t kib = 16; kib <= 256 * 1024; kib *= 2) {
        std::vector<Nodo> nodos(kib * 1024 / sizeof(Nodo));
        enlazar(nodos, azar);
        const Nodo* aqui = &nodos[0];
        std::print("{}", kib);
        const long pasos = 20'000;
        for (std::size_t i = 0; i < 2 * nodos.size(); ++i) aqui = aqui->siguiente;
        for (int vez = 0; vez < 40; ++vez) {
            const auto antes = ciclos();
            // region: seguir
            for (long i = 0; i < pasos; ++i) aqui = aqui->siguiente;
            // endregion
            usar(aqui);
            std::print(" {:.1f}", double(ciclos() - antes) / pasos);
        }
        std::println("");
    }
}
