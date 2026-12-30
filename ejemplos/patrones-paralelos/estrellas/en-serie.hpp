#pragma once
#include "fases.hpp"

// region: buscar
std::vector<Punto> buscar(const Foto& cruda, const Foto& oscura) {
    Foto limpia, suave;
    for (int y = 0; y < ALTO; ++y)
        limpiar(cruda, oscura, limpia, y);
    for (int y = 1; y < ALTO - 1; ++y)
        suavizar(limpia, suave, y);

    float total = 0;
    for (int y = 0; y < ALTO; ++y) total += sumar(suave, y);
    float umbral = 3 * total / (ANCHO * ALTO);

    std::vector<Punto> estrellas;
    for (int y = 1; y < ALTO - 1; ++y)
        for (int x = 1; x < ANCHO - 1; ++x)
            if (es_estrella(suave, umbral, x, y))
                estrellas.push_back({x, y});
    return estrellas;
}
// endregion
