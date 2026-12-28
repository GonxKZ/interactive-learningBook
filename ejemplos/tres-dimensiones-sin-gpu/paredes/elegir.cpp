#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>

#include "bsp.hpp"
#include "mapas.hpp"

// region: contar
struct Reparto { int delante = 0, detras = 0, cortadas = 0; };

Reparto probar(const std::vector<Pared> &paredes, std::size_t cual) {
    Reparto r;
    for (std::size_t i = 0; i < paredes.size(); i++) {
        if (i == cual) continue;
        double a = lado(paredes[cual], paredes[i].a);
        double b = lado(paredes[cual], paredes[i].b);
        if (std::min(a, b) >= -1e-9) r.delante++;
        else if (std::max(a, b) <= 1e-9) r.detras++;
        else r.cortadas++;
    }
    return r;
}
// endregion

// Prueba todas y se queda con la de menor precio.
std::size_t la_mejor(const std::vector<Pared> &paredes,
                     const auto &precio) {
    std::size_t mejor = 0;
    int menor = 1 << 30;
    for (std::size_t i = 0; i < paredes.size(); i++) {
        int este = precio(probar(paredes, i));
        if (este < menor) { menor = este; mejor = i; }
    }
    return mejor;
}

int nodos(const Nodo *n) {
    return n ? 1 + nodos(n->delante.get()) + nodos(n->detras.get()) : 0;
}

int hondura(const Nodo *n) {
    return n ? 1 + std::max(hondura(n->delante.get()),
                            hondura(n->detras.get())) : 0;
}

void contar(const char *como, const std::vector<Pared> &paredes,
            const auto &elegir) {
    auto raiz = construir(paredes, elegir);
    int n = nodos(raiz.get());
    std::cout << como << n << " trozos, " << n - int(paredes.size())
              << " cortes, " << hondura(raiz.get()) << " niveles\n";
}

int main() {
    for (int lado_de_plaza : {4, 8, 16}) {
        auto paredes = plaza(lado_de_plaza);
        std::cout << paredes.size() << " paredes\n";
        contar("  la primera      ", paredes,
               [](const auto &) { return std::size_t{0}; });
        // region: precios
        contar("  menos cortes    ", paredes, [](const auto &p) {
            return la_mejor(p, [](Reparto r) { return r.cortadas; });
        });
        contar("  más equilibrada ", paredes, [](const auto &p) {
            return la_mejor(p, [](Reparto r) {
                return std::abs(r.delante - r.detras);
            });
        });
        // endregion
        contar("  las dos cosas   ", paredes, [](const auto &p) {
            return la_mejor(p, [](Reparto r) {
                return 8 * r.cortadas + std::abs(r.delante - r.detras);
            });
        });
    }
}
