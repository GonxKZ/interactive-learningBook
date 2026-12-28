// Tres maneras de llevar un contador por hilo.
#pragma once
#include <atomic>
#include <string_view>

constexpr auto relajado = std::memory_order_relaxed;

// region: casillas
struct Junta {
    std::atomic<long> letras = 0;
};
struct alignas(64) Aparte {
    std::atomic<long> letras = 0;
};
// endregion

// region: cuenta
template <class Casilla>
void cuenta(std::string_view texto, Casilla& mia) {
    for (char c : texto)
        if (c != ' ')
            mia.letras.store(mia.letras.load(relajado) + 1, relajado);
}
// endregion

// region: apunta
template <class Casilla>
void cuenta_y_apunta(std::string_view texto, Casilla& mia) {
    long mias = 0;
    for (char c : texto) mias += c != ' ';
    mia.letras.store(mia.letras.load(relajado) + mias, relajado);
}
// endregion
