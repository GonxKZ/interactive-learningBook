#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>

#include "arbol.hpp"

void deshacer(Enlace& raiz) {  // de arriba abajo, porque hay ramas de veinte mil nodos
    while (raiz != nullptr) {
        if (raiz->izq != nullptr) {
            Enlace izq = std::move(raiz->izq);
            raiz->izq = std::move(izq->der);
            izq->der = std::move(raiz);
            raiz = std::move(izq);
        } else {
            raiz = std::move(raiz->der);
        }
    }
}

// region: medir
void probar(const char* nombre, const std::vector<long>& claves) {
    Enlace raiz;
    for (long k : claves) insertar(raiz, k);
    long miradas = 0;
    for (long k : claves) sitio(raiz, k, &miradas);
    std::printf("%-14s %10.1f claves miradas por búsqueda\n", nombre, double(miradas) / double(claves.size()));
    deshacer(raiz);
}
// endregion

int main() {
    std::vector<long> claves(20'000);
    for (std::size_t i = 0; i < claves.size(); ++i) claves[i] = long(i);
    std::mt19937_64 azar(2026);
    std::ranges::shuffle(claves, azar);
    probar("revueltas", claves);
    std::ranges::sort(claves);
    probar("en orden", claves);
}
