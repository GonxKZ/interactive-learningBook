// Una GPU de mentira. Los pases le llegan en orden, y cada uno empieza un paso
// después que el anterior aunque el anterior no haya acabado. En cada paso, los
// que están en marcha pintan una banda de 18 filas, y hay 60 bandas.
#pragma once
#include "grafo.hpp"

constexpr int BANDAS = 60;

// Una barrera delante de un pase le hace esperar a todos los que ha recibido
// antes, como en Vulkan. Devuelve cuántos pasos ha tardado el fotograma.
template <class Vale>
int pintar_solapados(const Grafo& g, Memoria& m, Vale vale) {
    std::vector<int> empieza(g.pases.size(), -1);
    int anterior = -1, acaban = 0;
    for (int p = 0; p < int(g.pases.size()); ++p) {
        if (g.pases[p].sobra) continue;
        const bool espera =
            std::ranges::any_of(g.barreras, [&](const Barrera& b) {
                return b.espera == p && vale(b);
            });
        empieza[p] = espera ? std::max(acaban, anterior + 1) : anterior + 1;
        anterior = empieza[p];
        acaban = std::max(acaban, empieza[p] + BANDAS);
    }
    for (int paso = 0; paso < acaban; ++paso)
        for (int p = 0; p < int(g.pases.size()); ++p) {
            const int banda = paso - empieza[p];
            if (empieza[p] >= 0 && banda >= 0 && banda < BANDAS)
                g.pases[p].pinta(m, {banda, BANDAS});
        }
    return acaban;
}
