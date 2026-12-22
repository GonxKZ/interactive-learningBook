// Mueve la misma pecera con el programa que se le pida y escribe cómo acaban sus partículas, con los
// bits de cada número. Con cualquiera de los programas tiene que salir lo mismo, y con una sola clase,
// lo mismo que escribe ejemplos/particulas/modelo/particulas.c.
//
// Usar: ./pecera PROGRAMA CUANTAS FOTOGRAMAS SEMILLA CLASES [barajados]
//       CLASES: 1, 3 o, si se compila con -DCON_BRASA=1, 4
#include <bit>
#include <cstdio>
#include <cstdlib>
#include <cstring>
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

static const Programa programas[] = {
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

static uint32_t mulberry32(uint32_t &estado) {
    uint32_t z = (estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}

static float uniforme(uint32_t &estado) { return static_cast<float>(mulberry32(estado) >> 8) / 16777216.0f; }

static std::vector<partida> partidas(int cuantas, uint32_t semilla, int clases) {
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
static void empujar(const Programa &programa, Vecinas &vecinas, std::vector<partida> &por_id) {
    programa.leer(por_id.data());
    vecinas.empujar(por_id.data());
    programa.empujar(por_id.data());
}

static void volcar(const Programa &programa, std::vector<partida> &por_id) {
    programa.leer(por_id.data());
    for (const partida &d : por_id)
        std::printf("%u %08x %08x %08x %08x\n", d.id, std::bit_cast<uint32_t>(d.x), std::bit_cast<uint32_t>(d.y),
                    std::bit_cast<uint32_t>(d.vx), std::bit_cast<uint32_t>(d.vy));
}

#ifndef SIN_PRINCIPAL
int main(int argc, char **argv) {
    const int clases = argc < 6 ? 0 : std::atoi(argv[5]);
    if (clases != 1 && clases != 3 + CON_BRASA)
        return std::fputs("uso: pecera PROGRAMA CUANTAS FOTOGRAMAS SEMILLA CLASES [barajados]\n", stderr), 2;
    const int cuantas = std::atoi(argv[2]), fotogramas = std::atoi(argv[3]);
    const auto semilla = static_cast<uint32_t>(std::strtoul(argv[4], nullptr, 10));
    const bool barajados = argc > 6 && std::strcmp(argv[6], "barajados") == 0;
    for (const Programa &programa : programas) {
        if (std::strcmp(programa.nombre, argv[1]) != 0) continue;
        std::vector<partida> por_id = partidas(cuantas, semilla, clases);
        Vecinas vecinas{cuantas};
        programa.crear(por_id.data(), cuantas, barajados, semilla);
        const float lado = lado_de_caja(cuantas);
        for (int k = 0; k < fotogramas; ++k) {
            empujar(programa, vecinas, por_id);
            programa.fotograma(lado); // lo único que cambia de un programa a otro
        }
        volcar(programa, por_id);
        return 0;
    }
    return std::fprintf(stderr, "no conozco el programa %s\n", argv[1]), 2;
}
#endif
