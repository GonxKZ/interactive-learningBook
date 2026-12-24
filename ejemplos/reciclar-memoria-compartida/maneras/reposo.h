#pragma once
#include <algorithm>
#include <array>
#include <climits>
#include <deque>
#include "tarifas.h"

class ConReposo {
    std::atomic<Tarifas*> vigente = new Tarifas(0);

    // region: datos
    std::atomic<long> reloj = 1;
    struct alignas(64) Hilo {
        std::atomic<long> visto = LONG_MAX;  // No está: no cuenta.
    };
    std::array<Hilo, max_hilos> hilos;
    struct Retirada {
        long hora;
        Tarifas* cual;
    };
    std::deque<Retirada> retiradas;
    // endregion

public:
    // region: lee
    template <class F>
    auto lee(int, F usa) {
        return usa(*vigente.load(acquire));
    }
    // Se llama cuando este hilo no tiene ninguna tarifa entre manos.
    void descansa(int h) {
        hilos[h].visto.store(reloj.load(acquire), release);
    }
    // endregion

    // region: llega
    // Antes de la primera lectura, y esperando a que se sepa.
    void llega(int h) {
        descansa(h);
        std::atomic_thread_fence(seq_cst);
    }
    void se_va(int h) { hilos[h].visto.store(LONG_MAX, release); }
    // endregion

    // region: publica
    void publica(Tarifas* nueva) {
        Tarifas* vieja = vigente.exchange(nueva, acq_rel);
        const long hora = reloj.fetch_add(1, acq_rel) + 1;
        retiradas.push_back({hora, vieja});
        std::atomic_thread_fence(seq_cst);
        long todos = LONG_MAX;
        for (Hilo& h : hilos)
            todos = std::min(todos, h.visto.load(acquire));
        while (!retiradas.empty() && retiradas.front().hora <= todos) {
            delete retiradas.front().cual;
            retiradas.pop_front();
        }
    }
    // endregion

    ~ConReposo() {
        for (const Retirada& r : retiradas) delete r.cual;
        delete vigente;
    }
};
