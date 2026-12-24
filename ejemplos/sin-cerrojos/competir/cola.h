#pragma once
#include <array>
#include <atomic>
#include <cstdint>
#include <optional>

// Los nodos se nombran por su número y el 0 es «nada». Cada enlace lleva
// al lado cuántas veces ha cambiado, como en la pila con contador.
using Enlace = std::uint64_t;
constexpr std::uint32_t nodos = 256;

inline std::uint32_t nodo(Enlace e) {
    return static_cast<std::uint32_t>(e);
}
inline Enlace tras(Enlace antes, std::uint32_t n) {
    return ((antes >> 32) + 1) << 32 | n;
}
inline bool cambia(std::atomic<Enlace>& donde, Enlace visto,
                   std::uint32_t n) {
    return donde.compare_exchange_strong(visto, tras(visto, n));
}

class Cola {
    std::atomic<Enlace> primero = 1, ultimo = 1;
    std::array<std::atomic<Enlace>, nodos + 1> sig{};
    std::array<std::atomic<long>, nodos + 1> valor{};
    std::atomic<Enlace> libres = 0;

    std::uint32_t pide() {
        Enlace l = libres.load();
        while (nodo(l) != 0 &&
               !cambia(libres, l, nodo(sig[nodo(l)].load())))
            l = libres.load();
        return nodo(l);
    }
    // Este nodo ya es solo de este hilo, pero otro puede llevar un rato
    // parado en `enlaza`, mirándolo, porque era el último. Si lee el
    // enlace nuevo, con `release` ve también que el final ha cambiado.
    void pon(std::uint32_t n, std::uint32_t siguiente) {
        sig[n].store(tras(sig[n].load(), siguiente),
                     std::memory_order_release);
    }
    void devuelve(std::uint32_t n) {
        Enlace l;
        do {
            l = libres.load();
            pon(n, nodo(l));
        } while (!cambia(libres, l, n));
    }

    // region: enlaza
    // Engancha el nodo detrás del último y dice cuál era el último.
    Enlace enlaza(std::uint32_t n) {
        for (;;) {
            Enlace u = ultimo.load();
            Enlace s = sig[nodo(u)].load();
            if (u != ultimo.load()) continue;
            if (nodo(s) == 0) {
                if (cambia(sig[nodo(u)], s, n)) return u;
            } else if (cambia(ultimo, u, nodo(s))) {
                ++ayudas;
            }
        }
    }
    // endregion

    std::uint32_t prepara(long v) {
        std::uint32_t n = pide();
        if (n == 0) return 0;
        // Lo verá quien vea el nodo enganchado, por el CAS de `enlaza`.
        valor[n].store(v, std::memory_order_relaxed);
        pon(n, 0);
        return n;
    }

public:
    std::atomic<long> ayudas = 0;

    // El nodo 1 es el de relleno y los demás están libres.
    Cola() {
        for (std::uint32_t n = 2; n <= nodos; ++n) devuelve(n);
    }

    // region: mete
    bool mete(long v) {
        std::uint32_t n = prepara(v);
        if (n == 0) return false;
        Enlace u = enlaza(n);
        cambia(ultimo, u, n);
        return true;
    }
    // endregion

    // region: a-medias
    // Lo que deja hecho un hilo que se para entre los dos cambios.
    void mete_a_medias(long v) { enlaza(prepara(v)); }
    // endregion

    // region: saca
    std::optional<long> saca() {
        for (;;) {
            Enlace p = primero.load();
            Enlace u = ultimo.load();
            Enlace s = sig[nodo(p)].load();
            if (p != primero.load()) continue;
            if (nodo(p) == nodo(u)) {
                if (nodo(s) == 0) return std::nullopt;
                if (cambia(ultimo, u, nodo(s))) ++ayudas;
                continue;
            }
            long v = valor[nodo(s)].load();
            if (cambia(primero, p, nodo(s))) {
                devuelve(nodo(p));
                return v;
            }
        }
    }
    // endregion
};
