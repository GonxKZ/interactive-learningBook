#pragma once
#include "bloques.hpp"
#include "virtuales.hpp"

// Están en otro archivo, para que el compilador no sepa qué capas llegan.
void guarda(Bloque partida, Salida& salida);
void guarda(Bloque partida, SalidaDeBloques& salida);

template <class S>
void guarda_directa(Bloque partida, S& salida) {
    for (const std::uint8_t byte : partida) salida.pon(byte);
}
