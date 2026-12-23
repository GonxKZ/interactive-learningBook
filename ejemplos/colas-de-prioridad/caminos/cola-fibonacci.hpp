#pragma once
#include <vector>

#include "fibonacci.hpp"

// El montículo de Fibonacci con la misma forma de llamarlo que los otros. Los nodos están todos
// pedidos de antemano y en orden de vértice, para no medir a `malloc`.
class ColaFibonacci {
public:
    struct Par {
        std::uint32_t distancia, vertice;
    };
    explicit ColaFibonacci(std::size_t vertices) : nodos_(vertices), dentro_(vertices, false) {}
    bool vacio() const { return f_.vacio(); }
    bool dentro(std::uint32_t v) const { return dentro_[v] != 0; }
    void meter(std::uint32_t v, std::uint32_t distancia) {
        nodos_[v].dato = v;
        nodos_[v].clave = distancia;
        dentro_[v] = 1;
        f_.meter(nodos_[v]);
    }
    void bajar_la_clave(std::uint32_t v, std::uint32_t distancia) { f_.bajar_la_clave(nodos_[v], distancia); }
    Par sacar() {
        const Fibonacci::Nodo& n = f_.sacar();
        dentro_[n.dato] = 0;
        return {n.clave, n.dato};
    }

private:
    Fibonacci f_;
    std::vector<Fibonacci::Nodo> nodos_;
    std::vector<char> dentro_;
};
