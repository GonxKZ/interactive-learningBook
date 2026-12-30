#include <cstdio>
#include <random>
#include <set>
#include <vector>

#include "nodo.hpp"

// En `extra` va la prioridad.
Nodo* insertar(Nodo* n, Nodo* nuevo) {
    if (n == nullptr) return nuevo;
    if (nuevo->clave < n->clave) {
        n->izq = insertar(n->izq, nuevo);
        return n->izq->extra > n->extra ? rotar_derecha(n) : n;
    }
    n->der = insertar(n->der, nuevo);
    return n->der->extra > n->extra ? rotar_izquierda(n) : n;
}

// region: quitar
Nodo* quitar(Nodo* n, Clave k) {
    if (n == nullptr) return nullptr;
    if (k < n->clave) {
        n->izq = quitar(n->izq, k);
        return n;
    }
    if (n->clave < k) {
        n->der = quitar(n->der, k);
        return n;
    }
    if (n->izq == nullptr) return n->der;
    if (n->der == nullptr) return n->izq;
    // Sube el hijo de más prioridad, y la clave que sobra baja un piso.
    Nodo* sube = n->izq->extra > n->der->extra ? rotar_derecha(n) : rotar_izquierda(n);
    (sube->izq == n ? sube->izq : sube->der) = quitar(n, k);
    return sube;
}
// endregion

bool bien(const Nodo* n, std::vector<Clave>& salen) {
    if (n == nullptr) return true;
    const bool izq = bien(n->izq, salen);
    salen.push_back(n->clave);
    const bool der = bien(n->der, salen);
    return izq && der && (n->izq == nullptr || n->izq->extra <= n->extra) &&
           (n->der == nullptr || n->der->extra <= n->extra);
}

int main() {
    std::mt19937_64 azar(1996);
    Almacen a;
    Nodo* raiz = nullptr;
    std::set<Clave> verdad;
    long quitadas = 0;
    for (int i = 0; i < 100'000; ++i) {
        const Clave k = azar() % 300;
        if (verdad.contains(k)) {
            raiz = quitar(raiz, k);
            verdad.erase(k);
            ++quitadas;
        } else {
            raiz = insertar(raiz, a.crear(k, azar()));
            verdad.insert(k);
        }
        std::vector<Clave> salen;
        if (!bien(raiz, salen) || salen != std::vector(verdad.begin(), verdad.end())) {
            std::puts("algo está mal");
            return 1;
        }
    }
    std::printf("%ld claves quitadas, y el treap sigue cumpliendo sus dos reglas\n", quitadas);
}
