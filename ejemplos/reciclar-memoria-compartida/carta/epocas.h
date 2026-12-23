#pragma once
#include <array>
#include <vector>
#include "barrera.h"
#include "tarifas.h"

template <class Barrera>
class ConEpocas {
    std::atomic<Tarifas*> vigente = new Tarifas(0);

    // region: datos
    std::atomic<long> epoca = 1;
    struct alignas(64) Hilo {
        std::atomic<long> dentro = 0;  // La época que vio, o 0 si está fuera.
        long ultima = 0;
        std::array<std::vector<Tarifas*>, 3> limbo;
        int retirados = 0;
    };
    std::array<Hilo, max_hilos> hilos;
    // endregion

    // region: entra
    void entra(int h) {
        Hilo& yo = hilos[h];
        long e = epoca.load(relaxed);
        for (;;) {
            yo.dentro.store(e, release);
            Barrera::anuncia();
            const long ahora = epoca.load(acquire);
            if (ahora == e) break;
            e = ahora;
        }
        if (e != yo.ultima) {
            yo.ultima = e;
            for (Tarifas* t : yo.limbo[e % 3]) delete t;
            yo.limbo[e % 3].clear();
        }
    }
    void sale(int h) { hilos[h].dentro.store(0, release); }
    // endregion

    // region: adelanta
    void adelanta() {
        long e = epoca.load(acquire);
        Barrera::revisa();
        for (Hilo& h : hilos) {
            const long suya = h.dentro.load(acquire);
            if (suya != 0 && suya != e) return;
        }
        epoca.compare_exchange_strong(e, e + 1, acq_rel);
    }
    // endregion

public:
    // region: usa
    template <class F>
    auto lee(int h, F usa) {
        entra(h);
        auto nota = usa(*vigente.load(acquire));
        sale(h);
        return nota;
    }
    void publica(Tarifas* nueva, int h = 0) {
        entra(h);
        Hilo& yo = hilos[h];
        yo.limbo[yo.ultima % 3].push_back(
            vigente.exchange(nueva, acq_rel));
        sale(h);
        if (++yo.retirados % 16 == 0) adelanta();
    }
    // endregion

    ~ConEpocas() {
        for (Hilo& h : hilos)
            for (auto& lista : h.limbo)
                for (Tarifas* t : lista) delete t;
        delete vigente;
    }
};
