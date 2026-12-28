#pragma once
#include <atomic>

using enum std::memory_order;

// region: nodo
struct Nodo {
    long valor = 0;
    Nodo* sig = nullptr;
};
// endregion

// region: treiber
class Pila {
    std::atomic<Nodo*> cima{nullptr};

public:
    // Las dos devuelven cuántas veces ha habido que repetir.
    int mete(Nodo* nuevo) {
        int repite = 0;
        nuevo->sig = cima.load(relaxed);
        while (!cima.compare_exchange_weak(nuevo->sig, nuevo,
                                           release, relaxed))
            ++repite;
        return repite;
    }

    int saca(Nodo*& vieja) {
        int repite = 0;
        vieja = cima.load(acquire);
        while (vieja != nullptr &&
               !cima.compare_exchange_weak(vieja, vieja->sig,
                                           acquire, acquire))
            ++repite;
        return repite;
    }
};
// endregion
