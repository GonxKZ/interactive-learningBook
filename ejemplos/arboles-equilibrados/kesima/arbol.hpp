#pragma once
#include <random>

#include "nodo.hpp"

// region: anotar
// En `extra` va cuántas claves hay en el subárbol. Es un treap con la prioridad fuera del nodo.
inline std::uint64_t cuantas(const Nodo* n) { return n == nullptr ? 0 : n->extra; }

inline Nodo* anotar(Nodo* n) {
    n->extra = 1 + cuantas(n->izq) + cuantas(n->der);
    return n;
}
// endregion

inline std::uint64_t prioridad(const Nodo* n) {
    std::uint64_t p = n->clave * 0x9e37'79b9'7f4a'7c15u;
    return p ^ p >> 29;
}

struct Contado {
    Almacen a;
    Nodo* raiz = nullptr;

    // region: insertar
    Nodo* insertar(Nodo* n, Clave k) {
        if (n == nullptr) return a.crear(k, 1);
        const bool izquierda = k < n->clave;
        Nodo*& hijo = izquierda ? n->izq : n->der;
        hijo = insertar(hijo, k);
        if (prioridad(hijo) <= prioridad(n)) return anotar(n);
        Nodo* sube = izquierda ? rotar_derecha(n) : rotar_izquierda(n);
        anotar(n);  // primero el que ha bajado
        return anotar(sube);
    }
    void insertar(Clave k) { raiz = insertar(raiz, k); }
    // endregion

    // region: preguntas
    // La clave que tiene `k` por delante. La menor es la 0.
    Clave kesima(std::uint64_t k) const {
        const Nodo* n = raiz;
        while (k != cuantas(n->izq)) {
            if (k < cuantas(n->izq)) {
                n = n->izq;
            } else {
                k -= cuantas(n->izq) + 1;
                n = n->der;
            }
        }
        return n->clave;
    }

    // Cuántas hay menores que x.
    std::uint64_t menores(Clave x) const {
        std::uint64_t suma = 0;
        for (const Nodo* n = raiz; n != nullptr;) {
            if (n->clave < x) {
                suma += cuantas(n->izq) + 1;
                n = n->der;
            } else {
                n = n->izq;
            }
        }
        return suma;
    }
    // endregion
};
