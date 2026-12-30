#pragma once
#include <algorithm>
#include <array>
#include <vector>
#include "barrera.h"
#include "tarifas.h"

template <class Barrera>
class ConPeligro {
    std::atomic<Tarifas*> vigente = new Tarifas(0);

    // region: anuncios
    // Cada uno en su línea de caché, para que no se molesten.
    struct alignas(64) Anuncio {
        std::atomic<Tarifas*> mira = nullptr;
    };
    std::array<Anuncio, max_hilos> anuncios;
    // endregion

    std::vector<Tarifas*> retiradas, miradas;
    static constexpr std::size_t bastantes = 2 * max_hilos;

public:
    // region: lee
    template <class F>
    auto lee(int hilo, F usa) {
        std::atomic<Tarifas*>& mira = anuncios[hilo].mira;
        Tarifas* t = vigente.load(relaxed);
        for (;;) {
            mira.store(t, release);
            Barrera::anuncia();
            Tarifas* ahora = vigente.load(acquire);
            if (ahora == t) break;
            t = ahora;
        }
        auto nota = usa(*t);
        mira.store(nullptr, release);
        return nota;
    }
    // endregion

    // region: publica
    void publica(Tarifas* nueva) {
        retiradas.push_back(vigente.exchange(nueva, acq_rel));
        if (retiradas.size() >= bastantes) revisa();
    }

    void revisa() {
        Barrera::revisa();
        miradas.clear();
        for (Anuncio& a : anuncios)
            miradas.push_back(a.mira.load(acquire));
        std::erase_if(retiradas, [&](Tarifas* t) {
            if (std::ranges::contains(miradas, t)) return false;
            delete t;
            return true;
        });
    }
    // endregion

    ~ConPeligro() {
        for (Tarifas* t : retiradas) delete t;
        delete vigente;
    }
};
