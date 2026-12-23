#include <cstdio>
#include <random>

#include "tabla.hpp"

// region: perder
template <class Quitar>
long perdidas(Quitar quitar) {
    Tabla t(16);
    std::mt19937_64 azar(2026);
    std::vector<Clave> claves(49'152);  // tres cuartos de las casillas
    for (Clave& k : claves) t.poner(k = azar());

    const std::size_t fuera = 4'915;  // una de cada diez
    for (std::size_t i = 0; i < fuera; ++i) {
        if (t.esta(claves[i])) quitar(t, claves[i]);
    }

    long no_encontradas = 0;
    for (std::size_t i = fuera; i < claves.size(); ++i) no_encontradas += !t.esta(claves[i]);
    return no_encontradas;
}
// endregion

int main() {
    std::puts("Se quitan 4915 claves de 49152. De las otras 44237, no se encuentran:");
    std::printf("  vaciando la casilla   %6ld\n", perdidas([](Tabla& t, Clave k) { t.vaciar(k); }));
    std::printf("  dejando una lápida    %6ld\n", perdidas([](Tabla& t, Clave k) { t.marcar(k); }));
    std::printf("  cerrando el hueco     %6ld\n", perdidas([](Tabla& t, Clave k) { t.cerrar(k); }));
}
