// Marcas para saber, en la traza de lackey, qué accesos son de cada operación.
//
// lackey solo apunta direcciones, así que se señala el principio y el final de cada operación con una
// escritura en una variable que no usa nadie más. Lo que queda fuera de las marcas (leer el caso, guardar
// el resultado, limpiar la memoria) es trabajo del programa de prueba y no se cuenta.
#pragma once
#include <cstdint>

extern "C" {
volatile std::uint32_t marca_empieza;
volatile std::uint32_t marca_acaba;
}

struct Medida {
    Medida() { marca_empieza = 1; }
    ~Medida() { marca_acaba = 1; }
    Medida(const Medida&) = delete;
    Medida& operator=(const Medida&) = delete;
};
