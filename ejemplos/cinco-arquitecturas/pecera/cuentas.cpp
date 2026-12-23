// Crea la pecera con el programa que se le pida y la mueve, sin buscar a las vecinas, que cuesta lo
// mismo en todos. Escribe cuántas veces ha pedido memoria ese programa y cuántos bytes en total.
//
// Usar: ./cuentas PROGRAMA CUANTAS FOTOGRAMAS [barajados]
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include "programas.hpp"

static long peticiones = 0;
static size_t bytes = 0;

// El montón de siempre, con un contador delante. `new` también pasa por aquí.
extern "C" void *__libc_malloc(size_t) noexcept;
extern "C" void *__libc_calloc(size_t, size_t) noexcept;
extern "C" void *malloc(size_t n) noexcept {
    ++peticiones, bytes += n;
    return __libc_malloc(n);
}
extern "C" void *calloc(size_t cuantos, size_t mide) noexcept {
    ++peticiones, bytes += cuantos * mide;
    return __libc_calloc(cuantos, mide);
}

int main(int argc, char **argv) {
    if (argc < 4) return std::fputs("uso: cuentas PROGRAMA CUANTAS FOTOGRAMAS [barajados]\n", stderr), 2;
    const int cuantas = std::atoi(argv[2]), fotogramas = std::atoi(argv[3]);
    const std::vector<partida> p = partidas(cuantas, 2026, 3);
    for (const Programa &programa : programas) {
        if (std::strcmp(programa.nombre, argv[1]) != 0) continue;
        peticiones = 0, bytes = 0;
        programa.crear(p.data(), cuantas, argc > 4, 2026);
        std::printf("%ld %zu\n", peticiones, bytes);
        for (int k = 0; k < fotogramas; ++k) programa.fotograma(lado_de_caja(cuantas));
    }
}
