#include <stdint.h>

// Se llama a sí misma desde dos sitios. El bit de abajo de `camino`
// dice desde cuál, y en cada llamada el camino gira una posición.
long baja(int fondo, uint64_t camino) {
    if (fondo == 0)
        return 0;
    uint64_t siguiente = camino >> 1 | camino << 63;
    if (camino & 1)
        return baja(fondo - 1, siguiente) + 1;
    return baja(fondo - 1, siguiente) * 3;
}
