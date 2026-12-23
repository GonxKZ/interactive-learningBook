// Un nodo es una de tres cosas, y el tipo lo dice.
#pragma once
#include <variant>
#include "objetos.hpp"

namespace variante {
// region: nodos
struct Nodo;
struct Numero {
    double valor;
};
struct Variable {
    int cual;
};
struct Binaria {
    char signo;
    std::unique_ptr<Nodo> a, b;
};
struct Nodo {
    std::variant<Numero, Variable, Binaria> es;
};
// endregion

template <class... F>
struct Casos : F... {
    using F::operator()...;
};

// region: evalua
inline double evalua(const Nodo& nodo, Variables v) {
    return std::visit(
        Casos{[](const Numero& n) { return n.valor; },
              [&](const Variable& n) { return v[n.cual]; },
              [&](const Binaria& n) {
                  return opera(n.signo, evalua(*n.a, v), evalua(*n.b, v));
              }},
        nodo.es);
}
// endregion
}  // namespace variante
