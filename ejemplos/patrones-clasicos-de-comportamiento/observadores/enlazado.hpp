// La lista va por dentro de los propios observadores.
#pragma once
#include "lienzo.hpp"

// region: enlazado
class Enlazado {
public:
    Enlazado() = default;
    Enlazado(const Enlazado&) = delete;  // la copia no estaría en la lista
    virtual ~Enlazado() { borrate(); }
    virtual void ha_cambiado(const Zona& zona) = 0;
    void borrate() {
        anterior->siguiente = siguiente;
        siguiente->anterior = anterior;
        anterior = siguiente = this;
    }

private:
    friend class LienzoEnlazado;
    // Quien no está en ninguna lista se apunta a sí mismo.
    Enlazado* anterior = this;
    Enlazado* siguiente = this;
};
// endregion

// region: lienzo
class LienzoEnlazado {
public:
    void apunta(Enlazado& o) { ponla_antes(o, cabeza); }
    void pinta(const Zona& zona) {
        Marca aqui;  // va por la lista, justo antes del siguiente
        ponla_antes(aqui, *cabeza.siguiente);
        while (aqui.siguiente != &cabeza) {
            Enlazado& o = *aqui.siguiente;
            ponla_antes(aqui, *o.siguiente);
            o.ha_cambiado(zona);
        }
    }

private:
    static void ponla_antes(Enlazado& o, Enlazado& de) {
        o.borrate();
        o.anterior = de.anterior;
        o.siguiente = &de;
        de.anterior->siguiente = &o;
        de.anterior = &o;
    }
    struct Marca : Enlazado {
        void ha_cambiado(const Zona&) override {}  // no es de nadie
    };
    Marca cabeza;
};
// endregion
