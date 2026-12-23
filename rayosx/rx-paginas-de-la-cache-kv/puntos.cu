#include <cuda_fp16.h>

constexpr int D = 64, TOPE = 2048, POR_BLOQUE = 16, BLOQUES_DE_UNA = TOPE / POR_BLOQUE;

// Los puntos de una posición nueva con todas las anteriores de su petición. Un bloque de 64 hilos por petición.
__global__ void puntos(const half *q, const half *K, const int *tabla, const int *largo, float *salida) {
    const int peticion = blockIdx.x, t = threadIdx.x, n = largo[peticion];
    // region: buscar
    for (int j = t; j < n; j += D) {
        const int bloque = tabla[peticion * BLOQUES_DE_UNA + j / POR_BLOQUE];
        const half *k = &K[static_cast<long long>(bloque * POR_BLOQUE + j % POR_BLOQUE) * D];
        float punto = 0;
#pragma unroll 1  // sin esto, el compilador escribe varias vueltas seguidas
        for (int c = 0; c < D; ++c) punto += __half2float(q[peticion * D + c]) * __half2float(k[c]);
        salida[peticion * TOPE + j] = punto * 0.125f;
    }
    // endregion
}
