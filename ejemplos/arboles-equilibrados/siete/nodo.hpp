#pragma once
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <utility>

using Clave = std::uint64_t;

// Un nodo que sirve para todos. Cada árbol usa `extra` para lo suyo.
struct Nodo {
    Clave clave;
    Nodo* izq = nullptr;
    Nodo* der = nullptr;
    std::uint64_t extra = 0;
};

// Los nodos no se mueven, y se liberan todos juntos.
struct Almacen {
    std::deque<Nodo> nodos;
    Nodo* crear(Clave k, std::uint64_t extra = 0) { return &nodos.emplace_back(Nodo{k, nullptr, nullptr, extra}); }
};

// region: rotar
// Sube el hijo derecho y baja n. Lo que colgaba entre los dos cambia de padre.
inline Nodo* rotar_izquierda(Nodo* n) {
    Nodo* sube = n->der;
    n->der = sube->izq;
    sube->izq = n;
    return sube;
}

inline Nodo* rotar_derecha(Nodo* n) {
    Nodo* sube = n->izq;
    n->izq = sube->der;
    sube->der = n;
    return sube;
}
// endregion

// Claves que mira una búsqueda, contando la buscada.
struct Forma {
    std::size_t altura = 0;
    double media = 0;
};

inline Forma medir(const Nodo* raiz) {
    std::deque<std::pair<const Nodo*, std::size_t>> pendientes{{raiz, 1}};
    std::size_t altura = 0, suma = 0, n = 0;
    while (!pendientes.empty()) {
        const auto [nodo, nivel] = pendientes.back();
        pendientes.pop_back();
        if (nodo == nullptr) continue;
        ++n;
        suma += nivel;
        altura = std::max(altura, nivel);
        pendientes.emplace_back(nodo->izq, nivel + 1);
        pendientes.emplace_back(nodo->der, nivel + 1);
    }
    return {altura, double(suma) / double(n)};
}
