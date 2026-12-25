// La rejilla. Reparte las partículas en celdas de lado 1 para que cada una solo tenga que mirar las
// nueve de alrededor.
#pragma once

#include <numeric>

#include "comun.hpp"

struct Rejilla {
    int por_lado;             // cuántas celdas hay en cada lado de la caja
    std::vector<int> inicio;  // las partículas de la celda c van de inicio[c] a inicio[c + 1] - 1
    std::vector<int> sitio;   // a qué posición va cada partícula en el reparto
    std::vector<int> libre;   // el siguiente hueco de cada celda, mientras se reparte

    Rejilla(std::size_t cuantas, float lado)
        : por_lado{std::max(1, static_cast<int>(lado))}, inicio(celdas() + 1), sitio(cuantas), libre(celdas()) {}

    int celdas() const { return por_lado * por_lado; }

    int celda_de(float x, float y) const {
        int cx = std::clamp(static_cast<int>(x), 0, por_lado - 1);
        int cy = std::clamp(static_cast<int>(y), 0, por_lado - 1);
        return cy * por_lado + cx;
    }

    // region: repartir
    // Contar, acumular y dar sitio. Las partículas de una misma celda conservan su orden, porque los
    // sitios se dan de la primera a la última. celda(i) dice en qué celda está la partícula i.
    template <class Celda>
    void repartir(Celda celda) {
        std::ranges::fill(inicio, 0);
        for (int i = 0; i < std::ssize(sitio); ++i) {
            sitio[i] = celda(i);
            ++inicio[sitio[i] + 1];
        }
        std::partial_sum(inicio.begin(), inicio.end(), inicio.begin());
        std::copy_n(inicio.begin(), celdas(), libre.begin());
        for (int& s : sitio) s = libre[s]++;
    }
    // endregion

    // region: vecinas
    // Llama a hacer(j) con cada partícula de las nueve celdas de alrededor de c, siempre en el mismo
    // orden: por filas de abajo arriba y, en cada fila, de izquierda a derecha.
    template <class Hacer>
    void vecinas(int c, Hacer hacer) const {
        int cx = c % por_lado, cy = c / por_lado;
        for (int y = std::max(0, cy - 1); y <= std::min(por_lado - 1, cy + 1); ++y)
            for (int x = std::max(0, cx - 1); x <= std::min(por_lado - 1, cx + 1); ++x)
                for (int j = inicio[y * por_lado + x]; j < inicio[y * por_lado + x + 1]; ++j) hacer(j);
    }
    // endregion

    // region: siguientes
    // Lo mismo con las cinco que van desde c en adelante: ella, la de su derecha y las tres de arriba. Toda
    // pareja de celdas vecinas sale una sola vez.
    template <class Hacer>
    void siguientes(int c, Hacer hacer) const {
        int cx = c % por_lado, cy = c / por_lado;
        for (int y = cy; y <= std::min(por_lado - 1, cy + 1); ++y)
            for (int x = y == cy ? cx : std::max(0, cx - 1); x <= std::min(por_lado - 1, cx + 1); ++x)
                for (int j = inicio[y * por_lado + x]; j < inicio[y * por_lado + x + 1]; ++j) hacer(j);
    }
    // endregion
};
