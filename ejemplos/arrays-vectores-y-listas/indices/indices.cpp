#include <algorithm>
#include <cstdint>
#include <numeric>
#include <print>
#include <random>
#include <vector>
#include "medir.hpp"

// region: dos-formas
struct ConPuntero { ConPuntero* siguiente; };
struct ConIndice { std::uint32_t siguiente; };

const ConPuntero* saltar(const ConPuntero*, const ConPuntero* aqui) {
    return aqui->siguiente;
}
const ConIndice* saltar(const ConIndice* base, const ConIndice* aqui) {
    return base + aqui->siguiente;
}
// endregion

void apuntar(std::vector<ConPuntero>& v, std::uint32_t de, std::uint32_t a) {
    v[de].siguiente = &v[a];
}
void apuntar(std::vector<ConIndice>& v, std::uint32_t de, std::uint32_t a) {
    v[de].siguiente = a;
}

template <class Nodo>
double medir(const std::vector<std::uint32_t>& orden) {
    std::vector<Nodo> nodos(orden.size());
    for (std::size_t i = 0; i < orden.size(); ++i)
        apuntar(nodos, orden[i], orden[(i + 1) % orden.size()]);
    const Nodo* aqui = nodos.data();
    for (std::size_t i = 0; i < 2 * orden.size(); ++i)
        aqui = saltar(nodos.data(), aqui);
    double mejor = 1e18;
    const long pasos = 20'000;
    for (int vez = 0; vez < 100; ++vez) {
        const auto antes = ciclos();
        for (long i = 0; i < pasos; ++i) aqui = saltar(nodos.data(), aqui);
        usar(aqui);
        mejor = std::min(mejor, double(ciclos() - antes) / pasos);
    }
    return mejor;
}

int main() {
    fijar();
    std::mt19937_64 azar(5);
    std::println("  elementos   KiB  puntero   KiB  indice");
    for (std::uint32_t n = 1 << 10; n <= 1 << 23; n *= 2) {
        std::vector<std::uint32_t> orden(n);
        std::iota(orden.begin(), orden.end(), 0);
        std::ranges::shuffle(orden, azar);
        std::println("{:>11} {:>5} {:>8.1f} {:>5} {:>7.1f}", n,
                     n * sizeof(ConPuntero) / 1024, medir<ConPuntero>(orden),
                     n * sizeof(ConIndice) / 1024, medir<ConIndice>(orden));
    }
}
