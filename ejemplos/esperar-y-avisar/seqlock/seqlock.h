#pragma once
#include <array>
#include <atomic>
using enum std::memory_order;

using Datos = std::array<long, 4>;

// region: escribe
class Seqlock {
    std::atomic<unsigned> numero = 0;
    std::array<std::atomic<long>, 4> datos{};

public:
    void escribe(const Datos& nuevos) { // un solo hilo a la vez
        unsigned n = numero.load(relaxed);
        numero.store(n + 1, relaxed); // impar: está a medias
        std::atomic_thread_fence(release);
        for (int i = 0; i < 4; i++) datos[i].store(nuevos[i], relaxed);
        numero.store(n + 2, release); // par: ya se puede leer
    }
    // endregion

    // region: lee
    bool intenta(Datos& copia) const {
        unsigned antes = numero.load(acquire);
        for (int i = 0; i < 4; i++) copia[i] = datos[i].load(relaxed);
        std::atomic_thread_fence(acquire);
        return antes % 2 == 0 && numero.load(relaxed) == antes;
    }
    Datos lee() const {
        Datos copia;
        while (!intenta(copia)) {}
        return copia;
    }
    // endregion

    void copia_sin_mirar(Datos& copia) const {
        for (int i = 0; i < 4; i++) copia[i] = datos[i].load(relaxed);
    }
};
