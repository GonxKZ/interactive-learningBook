#include "coste.h"

#include <print>

// region: recursivos
// Un bucle paralelo sobre n elementos que cuestan 1: se parte por la mitad.
Coste bucle(long n) {
    if (n == 1) return {1, 1};
    return en_serie({1, 1}, a_la_vez(bucle(n / 2), bucle(n - n / 2)));
}

// Ordenar por mezcla: las mitades a la vez, y la mezcla de n, en serie.
Coste ordena(long n) {
    if (n == 1) return {1, 1};
    const double mezcla = static_cast<double>(n);
    return en_serie(a_la_vez(ordena(n / 2), ordena(n - n / 2)),
                    {mezcla, mezcla});
}
// endregion

void fila(const char* nombre, long n, Coste c) {
    std::println("{:<8}{:>10}{:>12.0f}{:>13.0f}{:>13.1f}", nombre, n,
                 c.trabajo, c.profundidad, c.trabajo / c.profundidad);
}

int main() {
    std::println("{:<8}{:>10}{:>12}{:>13}{:>13}", "", "n", "trabajo",
                 "profundidad", "paralelismo");
    for (long n : {8L, 1024L, 1048576L}) fila("bucle", n, bucle(n));
    for (long n : {8L, 1024L, 1048576L}) fila("ordena", n, ordena(n));
}
