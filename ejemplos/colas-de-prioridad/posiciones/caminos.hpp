#pragma once
#include <queue>
#include <utility>

#include "con-posiciones.hpp"
#include "grafo.hpp"

struct Cuentas {
    std::size_t metidos = 0, sacados = 0, bajadas = 0, sobran = 0, mas_llena = 0;
};

constexpr std::uint32_t LEJOS = UINT32_MAX;

// region: con-posiciones
// Cada vértice está una vez como mucho. Si aparece un camino más corto, se le baja la clave.
template <class Cola>
std::vector<std::uint32_t> bajando(const Grafo& g, Cuentas& n) {
    std::vector<std::uint32_t> distancia(g.vertices(), LEJOS);
    Cola cola(g.vertices());
    distancia[0] = 0;
    cola.meter(0, 0);
    ++n.metidos;
    while (!cola.vacio()) {
        const auto [d, v] = cola.sacar();
        ++n.sacados;
        for (const auto [hasta, largo] : g.de(v)) {
            if (d + largo >= distancia[hasta]) continue;
            distancia[hasta] = d + largo;
            if (cola.dentro(hasta)) {
                cola.bajar_la_clave(hasta, d + largo);
                ++n.bajadas;
            } else {
                cola.meter(hasta, d + largo);
                ++n.metidos;
            }
        }
    }
    return distancia;
}
// endregion

// region: repetidos
// Cada camino más corto se mete otra vez, y al salir se tiran los que ya no valen.
inline std::vector<std::uint32_t> repitiendo(const Grafo& g, Cuentas& n) {
    using Par = std::pair<std::uint32_t, std::uint32_t>;
    std::vector<std::uint32_t> distancia(g.vertices(), LEJOS);
    std::priority_queue<Par, std::vector<Par>, std::greater<>> cola;
    distancia[0] = 0;
    cola.push({0, 0});
    ++n.metidos;
    while (!cola.empty()) {
        const auto [d, v] = cola.top();
        cola.pop();
        ++n.sacados;
        if (d > distancia[v]) {
            ++n.sobran;
            continue;
        }
        for (const auto [hasta, largo] : g.de(v)) {
            if (d + largo >= distancia[hasta]) continue;
            distancia[hasta] = d + largo;
            cola.push({d + largo, hasta});
            ++n.metidos;
        }
    }
    return distancia;
}
// endregion
