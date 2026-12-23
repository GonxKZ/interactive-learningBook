#include <cstdio>
#include <random>

#include "construir.hpp"
#include "contada.hpp"

template <class Construye>
void probar(const char* nombre, const char* orden, Construye construye, std::vector<Contada> v) {
    const double n = double(v.size());
    Contada::a_cero();
    construye(v);
    // `std::swap` mueve tres veces.
    std::printf("%-16s %-9s %8.0f %14.2f %14.2f\n", nombre, orden, n, double(Contada::comparaciones) / n,
                double(Contada::movimientos) / 3 / n);
}

int main() {
    std::printf("                                          por cada número\n");
    std::printf("cómo             llegan          n  comparaciones  intercambios\n");
    for (const int n : {1000, 1'000'000}) {
        std::mt19937 azar(1964);
        std::vector<Contada> revueltos(static_cast<std::size_t>(n)), al_reves(static_cast<std::size_t>(n));
        for (Contada& x : revueltos) x.valor = int(azar() >> 1);
        for (int i = 0; i < n; ++i) al_reves[static_cast<std::size_t>(i)].valor = n - i;
        probar("uno a uno", "al azar", uno_a_uno<Contada>, revueltos);
        probar("de abajo arriba", "al azar", de_abajo_arriba<Contada>, revueltos);
        probar("uno a uno", "al revés", uno_a_uno<Contada>, al_reves);
        probar("de abajo arriba", "al revés", de_abajo_arriba<Contada>, al_reves);
    }
}
