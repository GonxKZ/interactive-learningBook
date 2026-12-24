#pragma once
#include <optional>
#include "peligro.h"

template <bool con_cuidado>
class Pila {
    std::atomic<Nodo*> cima = nullptr;

public:
    void mete(long valor) {
        Nodo* nuevo = new Nodo{valor, cima.load(relaxed)};
        while (!cima.compare_exchange_weak(nuevo->sig, nuevo, release,
                                           relaxed)) {}
    }

    // region: saca
    std::optional<long> saca(int h) {
        std::atomic<Nodo*>& mira = anuncios[h].mira;
        for (;;) {
            Nodo* vieja = cima.load(acquire);
            if constexpr (con_cuidado) {
                mira.store(vieja, release);
                std::atomic_thread_fence(seq_cst);
                if (cima.load(acquire) != vieja) continue;
            }
            // Si está vacía, lo que se ha anunciado es nullptr.
            if (vieja == nullptr) return std::nullopt;
            Nodo* detras = vieja->sig;
            if (!cima.compare_exchange_strong(vieja, detras, acq_rel))
                continue;
            mira.store(nullptr, release);
            const long valor = vieja->valor;
            if constexpr (con_cuidado) retira(vieja);
            else delete vieja;
            return valor;
        }
    }
    // endregion
};
