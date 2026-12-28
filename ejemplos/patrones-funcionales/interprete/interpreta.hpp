#pragma once
#include "lenguaje.hpp"

// region: interpreta
// M dice qué es un cálculo, cómo se hace uno que solo da un valor (`da`) y
// cómo se le pega lo que viene detrás (`ata`).
template <class M>
typename M::Calculo interpreta(const Expresion& e) {
    if (const auto* x = std::get_if<Numero>(&e.es)) return M::da(x->vale);
    if (const auto* x = std::get_if<Variable>(&e.es))
        return M::busca(x->nombre);
    const auto& [signo, izquierda, derecha] = std::get<Operacion>(e.es);
    return M::ata(interpreta<M>(*izquierda), [&](double a) {
        return M::ata(interpreta<M>(*derecha), [&, a](double b) {
            return M::opera(signo, a, b);
        });
    });
}
// endregion
