// Una GPU de mentira. Los pases le llegan en orden, y cada uno empieza un paso
// después que el anterior aunque el anterior no haya acabado. En cada paso, los
// que están en marcha pintan una banda de 18 filas, y hay 60 bandas.
#pragma once
#include "grafo.hpp"

constexpr int BANDAS = 60;

// En qué paso empieza cada pase, y en cuál han acabado todos.
struct Horario {
    std::vector<int> empieza;
    int ultimo = -1, acaban = 0;
};

// Una barrera delante de un pase le hace esperar a todos los que ha recibido
// antes, como en Vulkan, y esos incluyen los del fotograma `antes`.
template <class Vale>
Horario horario(const Grafo& g, Vale vale, const Horario& antes = {}) {
    Horario h{std::vector<int>(g.pases.size(), -1), antes.ultimo, antes.acaban};
    for (int p = 0; p < int(g.pases.size()); ++p) {
        if (g.pases[p].sobra) continue;
        const bool espera =
            std::ranges::any_of(g.barreras, [&](const Barrera& b) {
                return b.espera == p && vale(b);
            });
        h.empieza[p] = espera ? std::max(h.acaban, h.ultimo + 1) : h.ultimo + 1;
        h.ultimo = h.empieza[p];
        h.acaban = std::max(h.acaban, h.empieza[p] + BANDAS);
    }
    return h;
}

inline void pinta_lo_que_toca(const Grafo& g, Memoria& m, const Horario& h,
                              int paso) {
    for (int p = 0; p < int(g.pases.size()); ++p) {
        const int banda = paso - h.empieza[p];
        if (h.empieza[p] >= 0 && banda >= 0 && banda < BANDAS)
            g.pases[p].pinta(m, {banda, BANDAS});
    }
}

// Devuelve cuántos pasos ha tardado el fotograma.
template <class Vale>
int pintar_solapados(const Grafo& g, Memoria& m, Vale vale) {
    const Horario h = horario(g, vale);
    for (int paso = 0; paso < h.acaban; ++paso) pinta_lo_que_toca(g, m, h, paso);
    return h.acaban;
}
