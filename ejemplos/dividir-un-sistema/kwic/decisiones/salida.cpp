#include "salida.hpp"
#include <iostream>

void escribir(const Giros& giros, Orden& orden) {
    for (int sitio = 0; sitio < giros.cuantos(); ++sitio) {
        int g = orden.en(sitio), n = giros.palabras(g);
        for (int i = 0; i < n; ++i)
            std::cout << giros.palabra(g, i) << (i + 1 < n ? ' ' : '\n');
    }
}
