#pragma once
#include <array>
#include <atomic>
#include <cstdint>
#include <cstdlib>

using enum std::memory_order;

#ifndef VALLA
#define VALLA std::atomic_thread_fence(seq_cst)
#endif

// region: datos
template <class T>
class Cola {
    static constexpr std::int64_t sitios = 1024;
    alignas(64) std::atomic<std::int64_t> arriba{0};
    alignas(64) std::atomic<std::int64_t> abajo{0};
    alignas(64) std::array<std::atomic<T*>, sitios> casillas{};
    // endregion

public:
    // region: mete
    void mete(T* dato) {
        const auto b = abajo.load(relaxed);
        const auto a = arriba.load(acquire);
        if (b - a >= sitios) std::abort();
        casillas[b % sitios].store(dato, relaxed);
        std::atomic_thread_fence(release);
        abajo.store(b + 1, relaxed);
    }
    // endregion

    // region: saca
    T* saca() {
        const auto b = abajo.load(relaxed) - 1;
        abajo.store(b, relaxed);
        VALLA;
        auto a = arriba.load(relaxed);
        if (a > b) {
            abajo.store(b + 1, relaxed);
            return nullptr;
        }
        T* dato = casillas[b % sitios].load(relaxed);
        if (a < b) return dato;
        if (!arriba.compare_exchange_strong(a, a + 1, seq_cst, relaxed))
            dato = nullptr;
        abajo.store(b + 1, relaxed);
        return dato;
    }
    // endregion

    // region: roba
    T* roba() {
        auto a = arriba.load(acquire);
        std::atomic_thread_fence(seq_cst);
        const auto b = abajo.load(acquire);
        if (a >= b) return nullptr;
        T* dato = casillas[a % sitios].load(relaxed);
        if (!arriba.compare_exchange_strong(a, a + 1, seq_cst, relaxed))
            return nullptr;
        return dato;
    }
    // endregion

    std::int64_t largo() const {
        return abajo.load(relaxed) - arriba.load(relaxed);
    }
};
