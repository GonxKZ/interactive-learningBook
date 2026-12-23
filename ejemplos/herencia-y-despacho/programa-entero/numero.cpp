#include "nodo.hpp"

struct Numero : Nodo {
    double n;
    explicit Numero(double n) : n(n) {}
    double valor() const override { return n; }
};

std::unique_ptr<Nodo> leer(int cuantos) {
    return std::make_unique<Numero>(cuantos);
}
