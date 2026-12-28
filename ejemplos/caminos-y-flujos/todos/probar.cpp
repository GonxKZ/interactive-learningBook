#include <cstdio>
#include <random>

#include "todos.hpp"

// region: probar
/** Desde un origen, a base de pasadas. Es lento y no necesita potenciales. */
std::vector<int> bellman_ford(int n, const std::vector<Arista>& aristas, int origen) {
    std::vector<int> lejos(static_cast<std::size_t>(n), NUNCA);
    lejos[origen] = 0;
    for (int vuelta = 0; vuelta < n; ++vuelta)
        for (const auto [de, a, coste] : aristas)
            if (lejos[de] != NUNCA) lejos[a] = std::min(lejos[a], lejos[de] + coste);
    return lejos;
}

int main() {
    std::mt19937 azar(8);
    int negativas = 0;
    for (int prueba = 0; prueba < 2000; ++prueba) {
        const int n = 1 + static_cast<int>(azar() % 12), m = static_cast<int>(azar() % 40);
        std::vector<int> monte(static_cast<std::size_t>(n));
        for (int& h : monte) h = static_cast<int>(azar() % 50);
        std::vector<Arista> aristas;
        for (int i = 0; i < m; ++i) {
            const int de = static_cast<int>(azar() % n), a = static_cast<int>(azar() % n);
            aristas.push_back({de, a, static_cast<int>(azar() % 20) + monte[a] - monte[de]});
            negativas += aristas.back().coste < 0;
        }
        const auto cuesta = todos(n, aristas);
        for (int v = 0; v < n; ++v)
            if (cuesta[v] != bellman_ford(n, aristas, v)) return std::puts("no coinciden"), 1;
    }
    std::printf("2000 grafos con %d aristas negativas, y todas las distancias coinciden\n", negativas);
}
// endregion
