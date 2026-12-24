#pragma once
#include <array>
#include <atomic>
#include <cstddef>

using enum std::memory_order;

// region: anillo
constexpr std::size_t casillas = 1024;

class Anillo {
    std::array<long, casillas> datos{};
    alignas(64) std::atomic<std::size_t> metidos = 0;
    alignas(64) std::atomic<std::size_t> sacados = 0;

public:
    // Solo la llama un hilo.
    bool mete(long v) {
        std::size_t m = metidos.load(relaxed);
        if (m - sacados.load(acquire) == casillas) return false;
        datos[m % casillas] = v;
        metidos.store(m + 1, release);
        return true;
    }

    // Y esta, otro.
    bool saca(long& v) {
        std::size_t s = sacados.load(relaxed);
        if (metidos.load(acquire) == s) return false;
        v = datos[s % casillas];
        sacados.store(s + 1, release);
        return true;
    }
};
// endregion

// region: con-copia
class AnilloConCopia {
    std::array<long, casillas> datos{};
    alignas(64) std::atomic<std::size_t> metidos = 0;
    std::size_t copia_de_sacados = 0;  // Solo la usa quien mete.
    alignas(64) std::atomic<std::size_t> sacados = 0;
    std::size_t copia_de_metidos = 0;  // Y esta, quien saca.

public:
    long mira_quien_mete = 0, mira_quien_saca = 0;

    bool mete(long v) {
        std::size_t m = metidos.load(relaxed);
        if (m - copia_de_sacados == casillas) {
            copia_de_sacados = sacados.load(acquire);
            if (m - copia_de_sacados == casillas) return false;
            ++mira_quien_mete;
        }
        datos[m % casillas] = v;
        metidos.store(m + 1, release);
        return true;
    }

    bool saca(long& v) {
        std::size_t s = sacados.load(relaxed);
        if (copia_de_metidos == s) {
            copia_de_metidos = metidos.load(acquire);
            if (copia_de_metidos == s) return false;
            ++mira_quien_saca;
        }
        v = datos[s % casillas];
        sacados.store(s + 1, release);
        return true;
    }
};
// endregion
