#pragma once
#include <cstdint>
#include <map>

struct Vida {};
struct Veneno {};

// Lo que hay en cada columna, por el número de su componente.
struct Mundo {
    std::map<std::uint32_t, int> columna;
};
