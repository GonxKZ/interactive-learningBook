// Los seis programas tratados igual, la pecera con la que empiezan y el volcado con el que se comparan.
#pragma once

#include <bit>
#include <cstdio>
#include <vector>
#include "arquitecturas.h"
#include "clases.hpp"
#include "vecinas.hpp"

struct Programa {
    const char *nombre;
    void (*crear)(const partida *, int, int, uint32_t);
    void (*leer)(partida *);
    void (*empujar)(const partida *);
    void (*fotograma)(float);
};

inline const Programa programas[] = {
    {"objetos", objetos_crear, objetos_leer, objetos_empujar, objetos_fotograma},
    {"tabla", [](const partida *p, int n, int, uint32_t) { tabla_crear(p, n); }, tabla_leer, tabla_empujar,
     tabla_fotograma},
    {"variante", [](const partida *p, int n, int, uint32_t) { variante_crear(p, n); }, variante_leer,
     variante_empujar, variante_fotograma},
    {"campos", [](const partida *p, int n, int, uint32_t) { campos_crear(p, n); }, campos_leer, campos_empujar,
     campos_fotograma},
    {"ecs", [](const partida *p, int n, int, uint32_t) { ecs_crear(p, n); }, ecs_leer, ecs_empujar, ecs_fotograma},
    {"mezcla", mezcla_crear, mezcla_leer, mezcla_empujar, mezcla_fotograma},
};

inline uint32_t mulberry32(uint32_t &estado) {
    uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

inline float uniforme(uint32_t &estado) { return static_cast<float>(mulberry32(estado) >> 8) / 16777216.0f; }

inline std::vector<partida> partidas(int cuantas, uint32_t semilla, int clases) {
    const float lado = lado_de_caja(cuantas);
    std::vector<partida> p(static_cast<size_t>(cuantas));
    uint32_t estado = semilla, id = 0;
    for (partida &d : p) {
        d.clase = static_cast<int>(id) % clases;
        d.id = id;
        d.x = uniforme(estado) * lado;
        d.y = uniforme(estado) * lado;
        d.vx = uniforme(estado) - 0.5f;
        d.vy = uniforme(estado) - 0.5f;
        d.brillo = 1.0f;
        d.color = id * 2654435761u;
        ++id;
    }
    return p;
}

// Dónde está cada una y cuánto la empujan sus vecinas. Es igual para todos los programas.
inline void empujar(const Programa &programa, Vecinas &vecinas, std::vector<partida> &por_id) {
    programa.leer(por_id.data());
    vecinas.empujar(por_id.data());
    programa.empujar(por_id.data());
}

inline void volcar(const Programa &programa, std::vector<partida> &por_id) {
    programa.leer(por_id.data());
    for (const partida &d : por_id)
        std::printf("%u %08x %08x %08x %08x\n", d.id, std::bit_cast<uint32_t>(d.x), std::bit_cast<uint32_t>(d.y),
                    std::bit_cast<uint32_t>(d.vx), std::bit_cast<uint32_t>(d.vy));
}
