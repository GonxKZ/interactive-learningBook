#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <random>
#include <set>
#include <vector>

struct Grafo {
    std::vector<std::uint32_t> inicio, vecinos;
};

// region: al-reves
Grafo al_reves(const Grafo& g) {
    const auto n = static_cast<std::uint32_t>(g.inicio.size() - 1);
    Grafo otro{std::vector<std::uint32_t>(n + 1), std::vector<std::uint32_t>(g.vecinos.size())};
    for (const std::uint32_t w : g.vecinos) ++otro.inicio[w + 1];
    for (std::uint32_t v = 0; v < n; ++v) otro.inicio[v + 1] += otro.inicio[v];
    std::vector<std::uint32_t> libre(otro.inicio.begin(), otro.inicio.end() - 1);
    for (std::uint32_t v = 0; v < n; ++v)
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) otro.vecinos[libre[g.vecinos[k]]++] = v;
    return otro;
}
// endregion

/** Todas las aristas, como parejas sueltas. */
std::multiset<std::pair<std::uint32_t, std::uint32_t>> parejas(const Grafo& g, bool vueltas) {
    std::multiset<std::pair<std::uint32_t, std::uint32_t>> todas;
    for (std::uint32_t v = 0; v + 1 < g.inicio.size(); ++v)
        for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k)
            todas.insert(vueltas ? std::pair{g.vecinos[k], v} : std::pair{v, g.vecinos[k]});
    return todas;
}

int main() {
    std::mt19937 azar(12);
    for (int prueba = 0; prueba < 2000; ++prueba) {
        const std::uint32_t n = 1 + azar() % 40;
        Grafo g{{0}, {}};
        for (std::uint32_t v = 0; v < n; ++v) {
            for (std::uint32_t cuantos = azar() % 6; cuantos > 0; --cuantos) g.vecinos.push_back(azar() % n);
            g.inicio.push_back(static_cast<std::uint32_t>(g.vecinos.size()));
        }
        const Grafo otro = al_reves(g);
        // region: comprobar
        const bool mismas = parejas(g, true) == parejas(otro, false);
        bool en_orden = true;  // los vecinos de cada uno salen de menor a mayor
        for (std::uint32_t v = 0; v < n; ++v)
            en_orden &= std::is_sorted(otro.vecinos.begin() + otro.inicio[v], otro.vecinos.begin() + otro.inicio[v + 1]);
        // endregion
        if (!mismas || !en_orden) return std::printf("falla la prueba %d\n", prueba), 1;
    }
    std::puts("2000 grafos dados la vuelta, con las mismas aristas y los vecinos en orden");
}
