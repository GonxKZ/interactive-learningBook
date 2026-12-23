// El mismo árbol sin punteros, con los hijos siempre antes que el padre.
#pragma once
#include <cstdint>
#include <cstring>
#include <vector>
#include "objetos.hpp"

namespace seguido {
// region: nodos
struct Nodo {
    char clase;          // 'n', 'v' o el signo
    std::uint32_t cual;  // la variable, o el sitio del operando de la izquierda
    double valor;        // solo en los números
};
using Arbol = std::vector<Nodo>;
// endregion

// region: evalua
inline double evalua(const Arbol& arbol, Variables v,
                     std::vector<double>& sale) {
    sale.resize(arbol.size());
    for (std::size_t i = 0; i < arbol.size(); ++i) {
        const Nodo& n = arbol[i];
        if (n.clase == 'n') sale[i] = n.valor;
        else if (n.clase == 'v') sale[i] = v[n.cual];
        else sale[i] = opera(n.clase, sale[n.cual], sale[i - 1]);
    }
    return sale.back();
}
// endregion
}  // namespace seguido

namespace ordenes {
using Codigo = std::vector<std::uint8_t>;

// region: ordenes
inline double ejecuta(const Codigo& codigo, Variables v,
                      std::vector<double>& pila) {
    pila.clear();
    for (std::size_t i = 0; i < codigo.size();) {
        const char orden = static_cast<char>(codigo[i++]);
        if (orden == 'n') {  // detrás van los 8 bytes del número
            double valor;
            std::memcpy(&valor, &codigo[i], sizeof valor);
            pila.push_back(valor);
            i += sizeof valor;
        } else if (orden == 'v') {  // detrás va cuál es
            pila.push_back(v[codigo[i++]]);
        } else {
            const double b = pila.back();
            pila.pop_back();
            pila.back() = opera(orden, pila.back(), b);
        }
    }
    return pila.back();
}
// endregion
}  // namespace ordenes
