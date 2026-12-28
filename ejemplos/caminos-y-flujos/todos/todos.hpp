#pragma once
#include <algorithm>
#include <functional>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

constexpr int NUNCA = std::numeric_limits<int>::max();

struct Arista {
    int de, a, coste;
};

// region: potenciales
/** Sube los potenciales lo justo para que ninguna arista salga negativa. Es Bellman-Ford con el signo cambiado. */
inline std::vector<int> potenciales(int n, const std::vector<Arista>& aristas) {
    std::vector<int> f(static_cast<std::size_t>(n));
    for (int vuelta = 0; vuelta < n; ++vuelta)
        for (const auto [de, a, coste] : aristas) f[a] = std::max(f[a], f[de] - coste);
    return f;
}
// endregion

// region: todos
/** Lo que cuesta ir de cada uno a cada uno. Vale con costes negativos mientras no haya ciclos negativos. */
inline std::vector<std::vector<int>> todos(int n, const std::vector<Arista>& aristas) {
    const std::vector<int> f = potenciales(n, aristas);
    std::vector<std::vector<std::pair<int, int>>> salen(static_cast<std::size_t>(n));
    for (const auto [de, a, coste] : aristas) salen[de].emplace_back(a, coste + f[a] - f[de]);

    std::vector<std::vector<int>> cuesta;
    for (int origen = 0; origen < n; ++origen) {
        std::vector<int> lejos(static_cast<std::size_t>(n), NUNCA);
        std::priority_queue<std::pair<int, int>, std::vector<std::pair<int, int>>, std::greater<>> cola;
        lejos[origen] = 0;
        cola.emplace(0, origen);
        while (!cola.empty()) {
            const auto [d, v] = cola.top();
            cola.pop();
            if (d > lejos[v]) continue;
            for (const auto& [w, coste] : salen[v])
                if (d + coste < lejos[w]) lejos[w] = d + coste, cola.emplace(lejos[w], w);
        }
        for (int v = 0; v < n; ++v)
            if (lejos[v] != NUNCA) lejos[v] += f[origen] - f[v];
        cuesta.push_back(std::move(lejos));
    }
    return cuesta;
}
// endregion
