#include <algorithm>
#include <print>
#include <random>
#include <vector>
#include "medir.hpp"

struct alignas(64) Nodo {
    Nodo* siguiente;
};

// region: recorrer
// Da `pasos` saltos en total, repartidos entre `K` cadenas.
template <int K>
void recorrer(Nodo* (&aqui)[K], long pasos) {
    for (long i = 0; i < pasos / K; ++i)
        for (int c = 0; c < K; ++c) aqui[c] = aqui[c]->siguiente;
}
// endregion

template <int K>
void medir(const std::vector<Nodo*>& orden) {
    // region: repartir
    const std::size_t largo = orden.size() / K;
    Nodo* aqui[K];
    for (int c = 0; c < K; ++c) {
        for (std::size_t i = 0; i < largo; ++i)
            orden[c * largo + i]->siguiente = orden[c * largo + (i + 1) % largo];
        aqui[c] = orden[c * largo];
    }
    // endregion
    std::print("{}", K);
    const long pasos = 32'000;
    for (int vez = 0; vez < 40; ++vez) {
        const auto antes = ciclos();
        recorrer<K>(aqui, pasos);
        for (Nodo* nodo : aqui) usar(nodo);
        std::print(" {:.1f}", double(ciclos() - antes) / pasos);
    }
    std::println("");
}

int main() {
    fijar();
    std::vector<Nodo> nodos(4 * 1024 * 1024);
    std::vector<Nodo*> orden;
    for (Nodo& nodo : nodos) orden.push_back(&nodo);
    std::mt19937_64 azar(4);
    std::ranges::shuffle(orden, azar);
    medir<1>(orden);
    medir<2>(orden);
    medir<4>(orden);
    medir<8>(orden);
    medir<16>(orden);
    medir<32>(orden);
}
