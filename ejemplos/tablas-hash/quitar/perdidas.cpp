#include <cstdio>
#include <random>

#include "tabla.hpp"

// region: perder
struct Resultado {
    long quitadas = 0;
    long no_encontradas = 0;
};

template <class Quitar>
Resultado probar(Quitar quitar) {
    Tabla t(16);
    std::mt19937_64 azar(2026);
    std::vector<Clave> claves(49'152);  // tres cuartos de las casillas
    for (Clave& k : claves) t.poner(k = azar());

    Resultado r;
    for (std::size_t i = 0; i < claves.size(); ++i) {
        const bool esta = t.esta(claves[i]);
        if (i >= 4'915) {
            r.no_encontradas += !esta;
        } else if (esta) {
            quitar(t, claves[i]);
            ++r.quitadas;
        }
    }
    return r;
}
// endregion

template <class Quitar>
void escribir(const char* nombre, Quitar quitar) {
    const Resultado r = probar(quitar);
    std::printf("  %-20s %11ld %18ld\n", nombre, r.quitadas, r.no_encontradas);
}

int main() {
    std::puts("49152 claves. Hay que quitar 4915 y dejar 44237.");
    std::puts("                          quitadas   no se encuentran");
    escribir("vaciando la casilla", [](Tabla& t, Clave k) { t.vaciar(k); });
    escribir("dejando una lápida", [](Tabla& t, Clave k) { t.marcar(k); });
    escribir("cerrando el hueco", [](Tabla& t, Clave k) { t.cerrar(k); });
}
