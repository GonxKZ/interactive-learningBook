#include <algorithm>
#include <cstdio>
#include <random>

#include "tabla.hpp"

// region: relevar
// Media tabla llena. En cada relevo sale la clave más antigua y entra una nueva.
template <class Quitar>
void relevar(const char* nombre, Quitar quitar) {
    Tabla t(16);
    std::mt19937_64 azar(2026);
    std::vector<Clave> claves(32'768);
    for (Clave& k : claves) t.poner(k = azar());

    std::puts(nombre);
    std::size_t hechos = 0;
    for (std::size_t relevos : {0, 32'768, 65'536, 131'072, 262'144}) {
        for (; hechos < relevos; ++hechos) {
            Clave& vieja = claves[hechos % claves.size()];
            quitar(t, vieja);
            t.poner(vieja = azar());
        }
        const long vacias = std::ranges::count(t.casilla, vacia);
        t.miradas = 0;
        for (int i = 0; i < 20'000; ++i) t.esta(azar());
        std::printf("%8zu relevos %7ld casillas vacías %9.1f miradas si no está\n", relevos, vacias, t.miradas / 20'000.0);
    }
}
// endregion

int main() {
    relevar("con lápidas", [](Tabla& t, Clave k) { t.marcar(k); });
    relevar("cerrando el hueco", [](Tabla& t, Clave k) { t.cerrar(k); });
}
