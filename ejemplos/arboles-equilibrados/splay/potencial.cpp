#include <cmath>
#include <cstdio>
#include <random>

#include "splay.hpp"

// region: potencial
// La suma, para todos los nodos, del logaritmo de lo que cuelga de cada uno.
std::size_t sumar(const Nodo* n, double& potencial) {
    if (n == nullptr) return 0;
    const std::size_t cuelgan = 1 + sumar(n->izq, potencial) + sumar(n->der, potencial);
    potencial += std::log2(double(cuelgan));
    return cuelgan;
}

double potencial(const Splay& t) {
    double suma = 0;
    sumar(t.raiz, suma);
    return suma;
}
// endregion

int main() {
    const Clave n = 1000;
    Splay t;
    for (Clave k = 1; k <= n; ++k) t.insertar(k);
    const double tope = 3 * std::log2(double(n)) + 1;
    std::printf("mil claves en fila. El tope del lema es %.1f\n\n", tope);
    std::puts("búsqueda   giros   potencial   cambia   giros + cambio");

    double peor = 0;
    auto buscar = [&](Clave k, bool escribir) {
        const double antes = potencial(t);
        t.giros = 0;
        t.buscar(k);
        const double ahora = potencial(t), coste = double(t.giros) + ahora - antes;
        peor = std::max(peor, coste);
        if (escribir) std::printf("%8lu %7ld %11.0f %8.0f %16.1f\n", k, t.giros, ahora, ahora - antes, coste);
    };
    for (Clave k : {1u, 3u, 5u, 9u, 17u, 33u, 500u, 500u}) buscar(k, true);
    std::mt19937_64 azar(2026);
    for (int i = 0; i < 20'000; ++i) buscar(1 + azar() % n, false);
    std::printf("\nla peor suma en otras veinte mil búsquedas al azar: %.1f\n", peor);
}
