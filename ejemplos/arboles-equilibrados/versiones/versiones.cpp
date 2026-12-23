#include <cmath>
#include <cstdio>
#include <memory>
#include <random>
#include <vector>

// region: nodo
struct Nodo;
using Arbol = std::shared_ptr<const Nodo>;
struct Nodo {
    long clave;
    unsigned long prioridad;
    Arbol izq, der;
};
long creados = 0;

Arbol nodo(long clave, unsigned long prioridad, Arbol izq, Arbol der) {
    ++creados;
    return std::make_shared<const Nodo>(clave, prioridad, std::move(izq), std::move(der));
}
// endregion

// region: insertar
// Ningún nodo se toca. Los del camino se copian con un hijo cambiado, y los demás se comparten.
Arbol insertar(const Arbol& t, long k, unsigned long p) {
    if (t == nullptr) return nodo(k, p, nullptr, nullptr);
    if (k < t->clave) {
        Arbol izq = insertar(t->izq, k, p);
        if (izq->prioridad <= t->prioridad) return nodo(t->clave, t->prioridad, izq, t->der);
        return nodo(izq->clave, izq->prioridad, izq->izq, nodo(t->clave, t->prioridad, izq->der, t->der));
    }
    Arbol der = insertar(t->der, k, p);
    if (der->prioridad <= t->prioridad) return nodo(t->clave, t->prioridad, t->izq, der);
    return nodo(der->clave, der->prioridad, nodo(t->clave, t->prioridad, t->izq, der->izq), der->der);
}
// endregion

bool esta(const Arbol& t, long k) {
    const Nodo* n = t.get();
    while (n != nullptr && n->clave != k) n = (k < n->clave ? n->izq : n->der).get();
    return n != nullptr;
}

int main() {
    std::mt19937_64 azar(2026);
    std::vector<Arbol> version{nullptr};
    std::vector<long> metida{0};
    // region: versiones
    for (int i = 1; i <= 100'000; ++i) {
        const long k = long(azar() >> 1);
        metida.push_back(k);
        version.push_back(insertar(version.back(), k, azar()));
    }
    // endregion
    std::printf("cien mil inserciones, y se guardan las cien mil versiones\n");
    std::printf("nodos creados       %8ld, %.1f por inserción\n", creados, double(creados) / 1e5);
    std::printf("copiándolo todo   %10.0f\n", 1e5 * (1e5 + 1) / 2);

    long bien = 0;
    for (std::size_t i = 1; i <= 100'000; ++i) bien += esta(version[i], metida[i]) && !esta(version[i - 1], metida[i]);
    std::printf("claves que están en su versión y no en la anterior  %ld\n", bien);
}
