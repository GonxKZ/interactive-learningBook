#pragma once
#include <memory>
#include <utility>

// region: nodo
struct Nodo {
    long clave;
    std::unique_ptr<Nodo> izq;  // las menores
    std::unique_ptr<Nodo> der;  // las mayores
};
using Enlace = std::unique_ptr<Nodo>;
// endregion

// region: sitio
// El enlace donde está la clave o, si no está, donde tendría que ir.
inline Enlace& sitio(Enlace& raiz, long clave, long* miradas = nullptr) {
    Enlace* e = &raiz;
    while (*e != nullptr) {
        if (miradas != nullptr) ++*miradas;
        if ((*e)->clave == clave) break;
        e = clave < (*e)->clave ? &(*e)->izq : &(*e)->der;
    }
    return *e;
}

inline void insertar(Enlace& raiz, long clave) {
    Enlace& e = sitio(raiz, clave);
    if (e == nullptr) e = std::make_unique<Nodo>(clave);
}
// endregion

// region: quitar
inline void quitar(Enlace& raiz, long clave) {
    Enlace& e = sitio(raiz, clave);
    if (e == nullptr) return;
    if (e->izq != nullptr && e->der != nullptr) {
        // La siguiente en orden es la menor de las de su derecha, y no tiene hijo izquierdo.
        Enlace* menor = &e->der;
        while ((*menor)->izq != nullptr) menor = &(*menor)->izq;
        std::swap(e->clave, (*menor)->clave);
        *menor = std::move((*menor)->der);
    } else {
        e = std::move(e->izq != nullptr ? e->izq : e->der);
    }
}
// endregion
