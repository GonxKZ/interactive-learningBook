// Lo que hace falta para repartir un paso entre varios hilos sin que el resultado dependa de cuál llegue
// antes. Lo usan P8 y P9.
#pragma once

#include <barrier>
#include <thread>

#include "columnas.hpp"
#include "rejilla.hpp"

struct Tramo {
    int desde, hasta;
};

// La parte que le toca al hilo h si se reparten `total` cosas entre `hilos`.
inline Tramo tramo(int total, int h, int hilos) {
    auto corte = [&](long k) { return static_cast<int>(total * k / hilos); };
    return {corte(h), corte(h + 1)};
}

// Ejecuta trabajo(h) en cada hilo y espera a que acaben todos.
template <class Trabajo>
void en_equipo(int hilos, Trabajo trabajo) {
    std::vector<std::jthread> equipo;
    for (int h = 0; h < hilos; ++h) equipo.emplace_back(trabajo, h);
}

// region: rejilla
// El reparto de Rejilla con cada hilo ocupado de un tramo de partículas. Cada uno cuenta en su propio
// histograma. Al acumular, los sitios de una celda se dan primero a las partículas del hilo 0, luego a
// las del 1…, que es el orden que tenían en el array.
struct RejillaEnParalelo : Rejilla {
    std::vector<std::vector<int>> huecos;  // huecos[h][c]: el siguiente sitio del hilo h en la celda c

    RejillaEnParalelo(std::size_t cuantas, float lado, int hilos)
        : Rejilla(cuantas, lado), huecos(hilos, std::vector<int>(celdas())) {}

    template <class Celda>
    void contar(int h, Tramo mias, Celda celda) {
        std::ranges::fill(huecos[h], 0);
        for (int i = mias.desde; i < mias.hasta; ++i) {
            sitio[i] = celda(i);
            ++huecos[h][sitio[i]];
        }
    }

    void acumular() {  // lo hace un solo hilo
        int sitios = 0;
        for (int c = 0; c < celdas(); ++c) {
            inicio[c] = sitios;
            for (std::vector<int>& del_hilo : huecos) {
                int suyas = del_hilo[c];
                del_hilo[c] = sitios;
                sitios += suyas;
            }
        }
        inicio[celdas()] = sitios;
    }

    int sitio_para(int h, int i) { return huecos[h][sitio[i]]++; }
};
// endregion
