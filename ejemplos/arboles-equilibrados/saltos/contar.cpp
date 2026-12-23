#include <cmath>
#include <cstdio>

#include "lista.hpp"

int main() {
    std::puts("claves        p   niveles   punteros por clave   pasos por búsqueda   tope de Pugh");
    for (double p : {0.5, 0.25})
        for (std::size_t n : {1'000u, 1'000'000u}) {
            Lista l{p};
            std::mt19937_64 azar(2026);
            std::vector<Clave> claves(n);
            for (Clave& k : claves) k = azar();
            for (Clave k : claves) l.insertar(k);
            std::size_t punteros = 0;
            for (const auto& nodo : l.nodos) punteros += nodo->siguiente.size();
            long pasos = 0;
            for (Clave k : claves) l.buscar(k, &pasos);
            const double niveles = std::log2(double(n)) / std::log2(1 / p);
            std::printf("%-8zu %6.2f %9zu %20.2f %20.1f %14.1f\n", n, p, l.cabeza.siguiente.size(),
                        double(punteros) / double(n), double(pasos) / double(n), niveles / p + 1 / (1 - p));
        }
}
