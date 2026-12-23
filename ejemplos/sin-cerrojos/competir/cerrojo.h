#pragma once
#include <array>
#include <atomic>
#include <cstddef>
#include <mutex>
#include <optional>
#include <x86intrin.h>
#include "pilas.h"

// region: cerrojo
// Da vueltas leyendo y no duerme nunca, para medir solo las líneas de
// caché que van y vienen, sin el sistema por medio.
class Cerrojo {
    std::atomic<bool> cerrado = false;

public:
    void lock() {
        while (cerrado.exchange(true, acquire))
            while (cerrado.load(relaxed)) _mm_pause();
    }
    void unlock() { cerrado.store(false, release); }
};
// endregion

// region: pila
class PilaConCerrojo {
    Cerrojo cerrojo;
    Nodo* cima = nullptr;

public:
    void mete(Nodo* nuevo) {
        std::scoped_lock l(cerrojo);
        nuevo->sig = cima;
        cima = nuevo;
    }
    Nodo* saca() {
        std::scoped_lock l(cerrojo);
        Nodo* vieja = cima;
        if (vieja != nullptr) cima = vieja->sig;
        return vieja;
    }
};
// endregion

// region: cola
template <std::size_t sitios>
class ColaConCerrojo {
    Cerrojo cerrojo;
    std::size_t metidos = 0;
    std::size_t sacados = 0;
    std::array<long, sitios> datos{};

public:
    bool mete(long v) {
        std::scoped_lock l(cerrojo);
        if (metidos - sacados == sitios) return false;
        datos[metidos++ % sitios] = v;
        return true;
    }
    std::optional<long> saca() {
        std::scoped_lock l(cerrojo);
        if (metidos == sacados) return std::nullopt;
        return datos[sacados++ % sitios];
    }
};
// endregion
