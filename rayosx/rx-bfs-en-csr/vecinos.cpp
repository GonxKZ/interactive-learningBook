#include <cstdint>

struct Grafo {
    const std::uint32_t *inicio, *vecinos;
};

// Los vecinos de v que no se habían visto entran en la cola.
std::uint32_t* mirar(const Grafo& g, std::uint32_t v, std::uint32_t* lejos, std::uint32_t* cola) {
    for (std::uint32_t k = g.inicio[v]; k < g.inicio[v + 1]; ++k) {
        const std::uint32_t w = g.vecinos[k];
        if (lejos[w] == -1u) {
            lejos[w] = lejos[v] + 1;
            *cola++ = w;
        }
    }
    return cola;
}
