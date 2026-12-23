#include <cstdint>

struct Cola;
void meter(Cola& cola, std::uint32_t clave, std::uint32_t quien);

/** Mira si por aquí se llega antes a `w`. Si es así, lo apunta y lo mete en la cola. */
void relajar(Cola& cola, std::uint32_t* lejos, std::uint32_t desde, std::uint32_t segundos, std::uint32_t w) {
    const std::uint32_t nueva = desde + segundos;
    if (nueva >= lejos[w]) return;
    lejos[w] = nueva;
    meter(cola, nueva, w);
}
