#pragma once
#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <mutex>
#include <optional>
#include <utility>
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

// region: cola-de-nodos
// Los nodos de la cola de Michael y Scott, con su nodo de relleno y su
// lista de libres. El cerrojo hace innecesarios los CAS y los contadores.
template <std::uint32_t nodos>
class ColaDeNodosConCerrojo {
    Cerrojo cerrojo;
    std::uint32_t primero = 1, ultimo = 1, libres = 0;
    std::array<std::uint32_t, nodos + 1> sig{};
    std::array<long, nodos + 1> valor{};

public:
    ColaDeNodosConCerrojo() {
        for (std::uint32_t n = 2; n <= nodos; ++n)
            sig[n] = std::exchange(libres, n);
    }
    bool mete(long v) {
        std::scoped_lock l(cerrojo);
        std::uint32_t n = libres;
        if (n == 0) return false;
        libres = std::exchange(sig[n], 0);
        valor[n] = v;
        sig[ultimo] = n;
        ultimo = n;
        return true;
    }
    std::optional<long> saca() {
        std::scoped_lock l(cerrojo);
        std::uint32_t s = sig[primero];
        if (s == 0) return std::nullopt;
        sig[primero] = std::exchange(libres, primero);
        primero = s;
        return valor[s];
    }
};
// endregion
