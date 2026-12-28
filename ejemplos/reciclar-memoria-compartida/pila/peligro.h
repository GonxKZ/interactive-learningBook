#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <vector>

using enum std::memory_order;
constexpr int hilos = 4;

struct Nodo {
    long valor;
    Nodo* sig = nullptr;
};

// Un sitio para que cada hilo diga qué nodo está mirando.
struct alignas(64) Anuncio {
    std::atomic<Nodo*> mira = nullptr;
};
inline std::array<Anuncio, hilos> anuncios;

// region: retira
inline thread_local std::vector<Nodo*> retirados;

inline void revisa() {
    std::atomic_thread_fence(seq_cst);
    std::array<Nodo*, hilos> miran;
    for (int h = 0; h < hilos; ++h)
        miran[h] = anuncios[h].mira.load(acquire);
    std::erase_if(retirados, [&](Nodo* n) {
        if (std::ranges::contains(miran, n)) return false;
        delete n;
        return true;
    });
}

inline void retira(Nodo* n) {
    retirados.push_back(n);
    if (retirados.size() >= 2 * hilos) revisa();
}
// endregion
