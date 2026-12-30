#include <cstdint>

struct alignas(32) Nodo {
    float menor[3];
    float mayor[3];
    std::uint32_t otro;
    std::uint16_t cuantas;
    std::uint8_t eje;
};

const Nodo* primero(const Nodo* n) {
    return n + 1;
}

const Nodo* segundo(const Nodo* nodos, const Nodo* n) {
    return nodos + n->otro;
}
