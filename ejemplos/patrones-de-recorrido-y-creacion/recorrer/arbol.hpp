#pragma once
#include <generator>
#include <memory>
#include <vector>

// region: nodo
struct Nodo {
    int valor = 0;  // solo cuenta en las hojas
    std::unique_ptr<Nodo> a, b;
};
// endregion

// region: interno
template <class F>
void cada_hoja(const Nodo& n, F haz) {
    if (!n.a) return haz(n.valor), void();
    cada_hoja(*n.a, haz);
    cada_hoja(*n.b, haz);
}
// endregion

// region: externo
class Hojas {
public:
    explicit Hojas(const Nodo& raiz) { baja(&raiz); }
    bool quedan() const { return !pendientes.empty(); }
    int actual() const { return pendientes.back()->valor; }
    void sigue() {
        pendientes.pop_back();
        if (pendientes.empty()) return;
        const Nodo* n = pendientes.back();
        pendientes.pop_back();
        baja(n);
    }

private:
    // Lo que falta por la derecha de cada nodo por el que se ha bajado.
    void baja(const Nodo* n) {
        for (; n->a; n = n->a.get()) pendientes.push_back(n->b.get());
        pendientes.push_back(n);
    }
    std::vector<const Nodo*> pendientes;
};
// endregion

// region: generador
inline std::generator<int> hojas(const Nodo& n) {
    if (!n.a) {
        co_yield n.valor;
        co_return;
    }
    co_yield std::ranges::elements_of(hojas(*n.a));
    co_yield std::ranges::elements_of(hojas(*n.b));
}
// endregion
