// El mismo árbol completo, colocado en la memoria de cuatro maneras.
// Los nodos se nombran como en un montículo: el 1 es la raíz, y los
// hijos del n son el 2n y el 2n + 1.
#pragma once
#include <algorithm>
#include <bit>
#include <numeric>
#include <random>
#include <string_view>
#include <vector>

struct Nodo {
    int clave;
    int hijos[2]; // en qué casilla está cada uno, o −1
};

// region: colocar
// Coloca un trozo de `alto` pisos: primero la mitad de arriba, entera,
// y detrás, uno a uno, los trozos que cuelgan de ella.
void coloca(unsigned raiz, int alto, std::vector<unsigned>& orden) {
    if (alto == 1) {
        orden.push_back(raiz);
        return;
    }
    int arriba = alto / 2, abajo = alto - arriba;
    coloca(raiz, arriba, orden);
    for (unsigned cual = 0; cual < (1u << arriba); cual++)
        coloca((raiz << arriba) + cual, abajo, orden);
}
// endregion

void en_orden(unsigned raiz, int alto, std::vector<unsigned>& orden) {
    if (alto == 0) return;
    en_orden(2 * raiz, alto - 1, orden);
    orden.push_back(raiz);
    en_orden(2 * raiz + 1, alto - 1, orden);
}

// Qué nodo va en cada casilla.
std::vector<unsigned> orden_de(std::string_view como, int alto) {
    std::vector<unsigned> orden;
    if (como == "emde") coloca(1, alto, orden);
    else if (como == "claves") en_orden(1, alto, orden);
    else {
        orden.resize((1u << alto) - 1);
        std::iota(orden.begin(), orden.end(), 1u);
        if (como == "azar") {
            std::mt19937 azar{2026};
            std::shuffle(orden.begin(), orden.end(), azar);
        }
    }
    return orden;
}

struct Arbol {
    std::vector<Nodo> nodos;
    int raiz;
};

inline Arbol planta(std::string_view como, int alto) {
    auto orden = orden_de(como, alto);
    std::vector<int> casilla(orden.size() + 1);
    for (int donde = 0; unsigned nodo : orden) casilla[nodo] = donde++;
    Arbol arbol{std::vector<Nodo>(orden.size()), casilla[1]};
    for (unsigned nodo : orden) {
        int piso = std::bit_width(nodo) - 1, debajo = alto - piso - 1;
        unsigned en_su_piso = nodo - (1u << piso);
        auto hijo = [&](unsigned cual) {
            return debajo == 0 ? -1 : casilla[2 * nodo + cual];
        };
        // Las claves van de dos en dos desde el 1, y así hay huecos.
        int clave = 2 * ((2 * en_su_piso + 1) << debajo) - 1;
        arbol.nodos[casilla[nodo]] = {clave, {hijo(0), hijo(1)}};
    }
    return arbol;
}

// region: buscar
inline int busca(const Nodo* nodos, int donde, int clave) {
    while (donde >= 0 && nodos[donde].clave != clave)
        donde = nodos[donde].hijos[clave > nodos[donde].clave];
    return donde;
}
// endregion
