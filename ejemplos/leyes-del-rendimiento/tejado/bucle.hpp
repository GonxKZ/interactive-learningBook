#pragma once
#include <cstddef>
#include <cstring>

template <std::size_t numeros>
using Vector [[gnu::vector_size(4 * numeros)]] = float;

// region: bucle
// Lee datos seguidos, y con cada uno hace unas cuantas multiplicaciones
// y otras tantas sumas. Lleva doce resultados a la vez, para que ninguna
// cuenta tenga que esperar a la anterior.
template <class V, int veces>
[[gnu::noipa]] float bucle(const float* datos, std::size_t cuantos) {
    constexpr std::size_t ancho = sizeof(V) / sizeof(float);
    const V por = V{} + 0.999f;
    V suma[12] = {}, x[12];
    for (std::size_t i = 0; i + 12 * ancho <= cuantos; i += 12 * ancho) {
#pragma GCC unroll 12
        for (int j = 0; j < 12; j++)
            std::memcpy(&x[j], datos + i + j * ancho, sizeof(V));
#pragma GCC unroll 32
        for (int vez = 0; vez < veces; vez++)
#pragma GCC unroll 12
            for (int j = 0; j < 12; j++) suma[j] = suma[j] * por + x[j];
    }
    float primeros[ancho];
    for (int j = 1; j < 12; j++) suma[0] += suma[j];
    std::memcpy(primeros, &suma[0], sizeof(V));
    return primeros[0];
}
// endregion
