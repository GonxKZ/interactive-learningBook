#pragma once
#include <array>
#include <atomic>
#include <cstdint>

// Los nodos están en un array y se nombran por su número. 0 es «nada».
constexpr std::uint32_t nodos = 64;
inline std::array<std::atomic<std::uint32_t>, nodos + 1> sig;

// region: sin-contador
class PilaSola {
    std::atomic<std::uint32_t> cima = 0;

public:
    void mete(std::uint32_t nuevo) {
        std::uint32_t vista = cima.load();
        do {
            sig[nuevo].store(vista);
        } while (!cima.compare_exchange_weak(vista, nuevo));
    }

    std::uint32_t saca() {
        std::uint32_t vista = cima.load();
        while (vista != 0 &&
               !cima.compare_exchange_weak(vista, sig[vista].load())) {}
        return vista;
    }

    std::uint32_t primero() const { return cima.load(); }
};
// endregion

// region: con-contador
class PilaContada {
    // Los 32 bits bajos son el nodo, y los altos, cuántos cambios van.
    std::atomic<std::uint64_t> cima = 0;

    static std::uint64_t junta(std::uint64_t antes, std::uint32_t nodo) {
        std::uint64_t cambios = (antes >> 32) + 1;
        return cambios << 32 | nodo;
    }

public:
    void mete(std::uint32_t nuevo) {
        std::uint64_t vista = cima.load();
        do {
            sig[nuevo].store(static_cast<std::uint32_t>(vista));
        } while (!cima.compare_exchange_weak(vista, junta(vista, nuevo)));
    }

    std::uint32_t saca() {
        std::uint64_t vista = cima.load();
        std::uint32_t nodo;
        while ((nodo = static_cast<std::uint32_t>(vista)) != 0 &&
               !cima.compare_exchange_weak(
                   vista, junta(vista, sig[nodo].load()))) {}
        return nodo;
    }

    std::uint32_t primero() const {
        return static_cast<std::uint32_t>(cima.load());
    }
};
// endregion
