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
    void apunta(Enlazado& o) {
        o.borrate();
        o.anterior = cabeza.anterior;
        o.siguiente = &cabeza;
        cabeza.anterior->siguiente = &o;
        cabeza.anterior = &o;
    }
    void pinta(const Zona& zona) {
        for (Enlazado* o = cabeza.siguiente; o != &cabeza;) {
            Enlazado* otro = o->siguiente;  // por si `o` se borra
            o->ha_cambiado(zona);
            o = otro;
        }
    }

private:
    struct Cabeza : Enlazado {
        void ha_cambiado(const Zona&) override {}
    } cabeza;
};
// endregion
