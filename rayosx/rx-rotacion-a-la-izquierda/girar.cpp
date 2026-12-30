struct Nodo {
    long clave;
    Nodo *izq, *der;
};

void girar(Nodo*& sitio) {
    Nodo* baja = sitio;
    Nodo* sube = baja->der;
    baja->der = sube->izq;
    sube->izq = baja;
    sitio = sube;
}

struct ConPadre {
    long clave;
    ConPadre *padre, *izq, *der;
};

void girar(ConPadre* baja, ConPadre*& raiz) {
    ConPadre* sube = baja->der;
    ConPadre* centro = sube->izq;
    baja->der = centro;
    if (centro != nullptr) centro->padre = baja;
    sube->padre = baja->padre;
    if (baja == raiz) {
        raiz = sube;
    } else if (baja == baja->padre->izq) {
        baja->padre->izq = sube;
    } else {
        baja->padre->der = sube;
    }
    sube->izq = baja;
    baja->padre = sube;
}
