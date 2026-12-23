#pragma once
#include <random>

#include "nodo.hpp"

// region: simple
struct Simple {
    Almacen a;
    Nodo* raiz = nullptr;

    void insertar(Clave k) {
        Nodo** sitio = &raiz;
        while (*sitio != nullptr) sitio = k < (*sitio)->clave ? &(*sitio)->izq : &(*sitio)->der;
        *sitio = a.crear(k);
    }
};
// endregion

// region: avl
// En `extra` va la altura del subárbol.
struct Avl {
    Almacen a;
    Nodo* raiz = nullptr;
    long giros = 0;

    static std::uint64_t alto(const Nodo* n) { return n == nullptr ? 0 : n->extra; }
    static long diferencia(const Nodo* n) { return long(alto(n->der)) - long(alto(n->izq)); }
    static Nodo* anotar(Nodo* n) {
        n->extra = 1 + std::max(alto(n->izq), alto(n->der));
        return n;
    }
    Nodo* a_la_izquierda(Nodo* n) {
        ++giros;
        Nodo* sube = rotar_izquierda(n);
        anotar(n);
        return anotar(sube);
    }
    Nodo* a_la_derecha(Nodo* n) {
        ++giros;
        Nodo* sube = rotar_derecha(n);
        anotar(n);
        return anotar(sube);
    }

    Nodo* equilibrar(Nodo* n) {
        anotar(n);
        if (diferencia(n) == 2) {
            if (diferencia(n->der) < 0) n->der = a_la_derecha(n->der);
            return a_la_izquierda(n);
        }
        if (diferencia(n) == -2) {
            if (diferencia(n->izq) > 0) n->izq = a_la_izquierda(n->izq);
            return a_la_derecha(n);
        }
        return n;
    }

    Nodo* insertar(Nodo* n, Clave k) {
        if (n == nullptr) return a.crear(k, 1);
        if (k < n->clave) {
            n->izq = insertar(n->izq, k);
        } else {
            n->der = insertar(n->der, k);
        }
        return equilibrar(n);
    }
    void insertar(Clave k) { raiz = insertar(raiz, k); }
};
// endregion

// region: rojinegro
// En `extra` va el color. 1 es rojo, y un nodo recién metido lo es siempre.
inline bool rojo(const Nodo* n) { return n != nullptr && n->extra == 1; }

struct Rojinegro {
    Almacen a;
    Nodo* raiz = nullptr;
    long giros = 0;

    // Arregla dos rojos seguidos que cuelgan de n, que es negro.
    Nodo* arreglar(Nodo* n, bool por_la_derecha) {
        Nodo*& hijo = por_la_derecha ? n->der : n->izq;
        Nodo* tio = por_la_derecha ? n->izq : n->der;
        const bool por_fuera = rojo(por_la_derecha ? hijo->der : hijo->izq);
        const bool por_dentro = rojo(por_la_derecha ? hijo->izq : hijo->der);
        if (!rojo(hijo) || !(por_fuera || por_dentro)) return n;
        if (rojo(tio)) {  // un nodo de cuatro claves que ya no cabe, y se parte
            hijo->extra = tio->extra = 0;
            n->extra = 1;
            return n;
        }
        if (por_dentro) {
            ++giros;
            hijo = por_la_derecha ? rotar_derecha(hijo) : rotar_izquierda(hijo);
        }
        ++giros;
        Nodo* sube = por_la_derecha ? rotar_izquierda(n) : rotar_derecha(n);
        std::swap(sube->extra, n->extra);
        return sube;
    }

    Nodo* insertar(Nodo* n, Clave k) {
        if (n == nullptr) return a.crear(k, 1);
        const bool derecha = !(k < n->clave);
        Nodo*& hijo = derecha ? n->der : n->izq;
        hijo = insertar(hijo, k);
        return rojo(n) ? n : arreglar(n, derecha);
    }
    void insertar(Clave k) {
        raiz = insertar(raiz, k);
        raiz->extra = 0;
    }
};
// endregion

// region: llrb
struct Llrb {
    Almacen a;
    Nodo* raiz = nullptr;
    long giros = 0;

    static Nodo* con_colores(Nodo* sube, Nodo* baja) {
        sube->extra = baja->extra;
        baja->extra = 1;
        return sube;
    }

    Nodo* insertar(Nodo* n, Clave k) {
        if (n == nullptr) return a.crear(k, 1);
        if (k < n->clave) {
            n->izq = insertar(n->izq, k);
        } else {
            n->der = insertar(n->der, k);
        }
        if (rojo(n->der) && !rojo(n->izq)) ++giros, n = con_colores(rotar_izquierda(n), n);
        if (rojo(n->izq) && rojo(n->izq->izq)) ++giros, n = con_colores(rotar_derecha(n), n);
        if (rojo(n->izq) && rojo(n->der)) n->extra ^= 1, n->izq->extra ^= 1, n->der->extra ^= 1;
        return n;
    }
    void insertar(Clave k) {
        raiz = insertar(raiz, k);
        raiz->extra = 0;
    }
};
// endregion

// region: treap
// En `extra` va la prioridad, sacada al azar.
struct Treap {
    std::mt19937_64 azar{7};
    Almacen a;
    Nodo* raiz = nullptr;
    long giros = 0;

    Nodo* insertar(Nodo* n, Clave k, std::uint64_t prioridad) {
        if (n == nullptr) return a.crear(k, prioridad);
        if (k < n->clave) {
            n->izq = insertar(n->izq, k, prioridad);
            if (n->izq->extra > n->extra) ++giros, n = rotar_derecha(n);
        } else {
            n->der = insertar(n->der, k, prioridad);
            if (n->der->extra > n->extra) ++giros, n = rotar_izquierda(n);
        }
        return n;
    }
    void insertar(Clave k) { raiz = insertar(raiz, k, azar()); }
};
// endregion
