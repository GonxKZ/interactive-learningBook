// Mueve la misma pecera con el programa que se le pida y escribe cómo acaban sus partículas, con los
// bits de cada número. Con cualquiera de los programas tiene que salir lo mismo.
//
// Usar: ./pecera PROGRAMA CUANTAS FOTOGRAMAS SEMILLA [barajados]
#include <cstdlib>
#include <cstring>
#include <vector>
#include "arquitecturas.h"
#include "clases_lab10.hpp"

using namespace particulas_lab10;

struct Programa {
    const char *nombre;
    void (*crear)(const partida *, int, int, uint32_t);
    void (*fotograma)(float);
    void (*leer)(partida *);
};

static const Programa programas[] = {
    {"objetos", objetos_crear, objetos_fotograma, objetos_leer},
    {"tabla", [](const partida *p, int n, int, uint32_t) { tabla_crear(p, n); }, tabla_fotograma, tabla_leer},
    {"variante", [](const partida *p, int n, int, uint32_t) { variante_crear(p, n); }, variante_fotograma, variante_leer},
    {"campos", [](const partida *p, int n, int, uint32_t) { campos_crear(p, n); }, campos_fotograma, campos_leer},
    {"ecs", [](const partida *p, int n, int, uint32_t) { ecs_crear(p, n); }, ecs_fotograma, ecs_leer},
    {"mezcla", mezcla_crear, mezcla_fotograma, mezcla_leer},
};

std::vector<partida> partidas(int cuantas, uint32_t semilla) {
    const float lado = lado_de_caja(cuantas);
    std::vector<partida> p(static_cast<size_t>(cuantas));
    uint32_t estado = semilla;
    for (int i = 0; i < cuantas; ++i) {
        partida &d = p[static_cast<size_t>(i)];
        d.clase = i % (3 + CON_BRASA);
        d.id = static_cast<uint32_t>(i);
        d.x = uniforme(estado) * lado;
        d.y = uniforme(estado) * lado;
        d.vx = uniforme(estado) - 0.5f;
        d.vy = uniforme(estado) - 0.5f;
        d.brillo = 1.0f;
        d.color = d.id * 2654435761u;
        d.edad = 0;
    }
    return p;
}

#ifndef SIN_PRINCIPAL
int main(int argc, char **argv) {
    if (argc < 5) return std::fputs("uso: pecera PROGRAMA CUANTAS FOTOGRAMAS SEMILLA [barajados]\n", stderr), 2;
    const int cuantas = std::atoi(argv[2]), fotogramas = std::atoi(argv[3]);
    const auto semilla = static_cast<uint32_t>(std::strtoul(argv[4], nullptr, 10));
    const bool barajados = argc > 5 && std::strcmp(argv[5], "barajados") == 0;
    const float lado = lado_de_caja(cuantas);
    for (const Programa &programa : programas) {
        if (std::strcmp(programa.nombre, argv[1]) != 0) continue;
        const std::vector<partida> p = partidas(cuantas, semilla);
        std::vector<partida> al_final(p.size());
        programa.crear(p.data(), cuantas, barajados, semilla);
        for (int k = 0; k < fotogramas; ++k) programa.fotograma(lado);
        programa.leer(al_final.data());
        for (const partida &d : al_final) volcar_linea(d.id, d.x, d.y, d.vx, d.vy);
        return 0;
    }
    return std::fprintf(stderr, "no conozco el programa %s\n", argv[1]), 2;
}
#endif
