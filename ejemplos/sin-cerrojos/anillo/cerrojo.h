#pragma once
#include <mutex>
#include <x86intrin.h>
#include "anillo.h"

// Un cerrojo que da vueltas leyendo y no duerme.
class Cerrojo {
    std::atomic<bool> cerrado = false;

public:
    void lock() {
        while (cerrado.exchange(true, acquire))
            while (cerrado.load(relaxed)) _mm_pause();
    }
    void unlock() { cerrado.store(false, release); }
};

// La misma cola que el anillo, con cerrojo.
class ColaConCerrojo {
    Cerrojo cerrojo;
    std::size_t metidos = 0;
    std::size_t sacados = 0;
    std::array<long, casillas> datos{};

public:
    bool mete(long v) {
        std::scoped_lock l(cerrojo);
        if (metidos - sacados == casillas) return false;
        datos[metidos++ % casillas] = v;
        return true;
    }
    bool saca(long& v) {
        std::scoped_lock l(cerrojo);
        if (metidos == sacados) return false;
        v = datos[sacados++ % casillas];
        return true;
    }
};
