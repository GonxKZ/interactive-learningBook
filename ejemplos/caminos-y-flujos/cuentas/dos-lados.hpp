#pragma once
#include "ciudad.hpp"

struct Encuentro {
    std::uint32_t segundos, por_el_primero;
    std::size_t cerradas;
};

// region: dos-lados
/** Una búsqueda desde cada extremo, por turnos. Avanza siempre la que va más atrasada. */
inline Encuentro desde_los_dos(const Ciudad& ciudad, Esquina origen, Esquina destino) {
    struct Lado {
        std::vector<std::uint32_t> lejos;
        std::vector<char> cerrada;
        std::priority_queue<std::pair<std::uint32_t, Esquina>, std::vector<std::pair<std::uint32_t, Esquina>>, std::greater<>> cola;
    } lados[2];
    for (Lado& lado : lados) lado.lejos.assign(ciudad.esquinas(), NUNCA), lado.cerrada.assign(ciudad.esquinas(), false);
    lados[0].lejos[origen] = 0, lados[0].cola.emplace(0, origen);
    lados[1].lejos[destino] = 0, lados[1].cola.emplace(0, destino);

    std::uint32_t mejor = NUNCA;
    for (std::size_t cerradas = 0;;) {
        const bool cual = lados[1].cola.top().first < lados[0].cola.top().first;
        Lado &este = lados[cual], &otro = lados[!cual];
        const Esquina v = este.cola.top().second;
        este.cola.pop();
        if (este.cerrada[v]) continue;
        este.cerrada[v] = true, ++cerradas;
        if (otro.cerrada[v]) return {mejor, este.lejos[v] + otro.lejos[v], cerradas};
        ciudad.calles(v, [&](Esquina w, std::uint32_t segundos) {
            if (este.lejos[v] + segundos >= este.lejos[w]) return;
            este.lejos[w] = este.lejos[v] + segundos;
            este.cola.emplace(este.lejos[w], w);
            if (otro.lejos[w] != NUNCA) mejor = std::min(mejor, este.lejos[w] + otro.lejos[w]);
        });
    }
}
// endregion
