#include "guardar.hpp"

// region: guarda
void guarda(Bloque partida, Salida& salida) {
    for (const std::uint8_t byte : partida) salida.pon(byte);
}
// endregion

void guarda(Bloque partida, SalidaDeBloques& salida) {
    for (; !partida.empty();) {
        const std::size_t n = std::min<std::size_t>(4096, partida.size());
        salida.pon(partida.first(n));
        partida = partida.subspan(n);
    }
}
