#pragma once
#include <bit>
#include <cstddef>
#include <span>
#include <vector>

// Las claves de un array ordenado puestas como se numeran los nodos de un árbol, piso a piso.
class Eytzinger {
public:
    explicit Eytzinger(std::span<const int> ordenadas) : t_(ordenadas.size() + 1) {
        colocar(ordenadas, 0, 1);
    }

    // region: colocar
    // Recorre el árbol en orden, primero lo que cuelga a la izquierda de k, luego k, y va dejando las claves.
    std::size_t colocar(std::span<const int> ordenadas, std::size_t i, std::size_t k) {
        if (k >= t_.size()) return i;
        i = colocar(ordenadas, i, 2 * k);
        t_[k] = ordenadas[i++];
        return colocar(ordenadas, i, 2 * k + 1);
    }
    // endregion

    // region: buscar
    // En qué casilla está la primera clave que no es menor que x. Si no hay ninguna, 0.
    std::size_t buscar(int x) const {
        std::size_t k = 1;
        while (k < t_.size()) k = 2 * k + (t_[k] < x);
        return k >> (std::countr_one(k) + 1);
    }
    // endregion

    const std::vector<int>& casillas() const { return t_; }

private:
    std::vector<int> t_;  // la casilla 0 no se usa
};
