#pragma once

// region: kernel
__global__ void solo_ffma(float *nada, int vueltas) {
    float x[8];
    for (int i = 0; i < 8; i++) x[i] = threadIdx.x + i;
#pragma unroll 32
    for (int v = 0; v < vueltas; v++)
        for (int i = 0; i < 8; i++) x[i] = x[i] * 0.9999f + 0.0001f;
    float suma = 0;
    for (float y : x) suma += y;
    if (suma == 12345.f) *nada = suma;  // para que el compilador no lo quite todo
}
// endregion
