// Mueve la misma pecera con el programa que se le pida y escribe cómo acaban sus partículas, con los
// bits de cada número. Con cualquiera de los programas tiene que salir lo mismo, y con una sola clase,
// lo mismo que escribe ejemplos/particulas/modelo/particulas.c.
//
// Usar: ./pecera PROGRAMA CUANTAS FOTOGRAMAS SEMILLA CLASES [barajados]
//       CLASES: 1, 3 o, si se compila con -DCON_BRASA=1, 4
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <vector>
#include "programas.hpp"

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
