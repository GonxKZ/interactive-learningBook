// Lo que se le hace a una foto, fila a fila.
#pragma once
#include "foto.hpp"

// region: limpiar
void limpiar(const Foto& cruda, const Foto& oscura,
             Foto& limpia, int y) {
    for (int x = 0; x < ANCHO; ++x)
        limpia.en(x, y) = cruda.en(x, y) - oscura.en(x, y);
}
// endregion

// region: suavizar
void suavizar(const Foto& limpia, Foto& suave, int y) {
    for (int x = 1; x < ANCHO - 1; ++x) {
        float suma = 0;
        for (int fila = y - 1; fila <= y + 1; ++fila)
            suma += limpia.en(x - 1, fila) + limpia.en(x, fila)
                  + limpia.en(x + 1, fila);
        suave.en(x, y) = suma / 9;
    }
}
// endregion

// region: sumar
float sumar(const Foto& foto, int y) {
    float suma = 0;
    for (int x = 0; x < ANCHO; ++x) suma += foto.en(x, y);
    return suma;
}
// endregion

// region: es-estrella
bool es_estrella(const Foto& suave, float umbral, int x, int y) {
    float p = suave.en(x, y);
    if (p <= umbral) return false;
    // Más que los cuatro de antes, y por lo menos como los de después.
    return p > suave.en(x - 1, y - 1) && p > suave.en(x, y - 1)
        && p > suave.en(x + 1, y - 1) && p > suave.en(x - 1, y)
        && p >= suave.en(x + 1, y) && p >= suave.en(x - 1, y + 1)
        && p >= suave.en(x, y + 1) && p >= suave.en(x + 1, y + 1);
}
// endregion
