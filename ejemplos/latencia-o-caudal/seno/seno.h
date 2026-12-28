#pragma once
#ifndef __CUDACC__
#define __host__
#define __device__
#endif

// region: seno
__host__ __device__ inline float seno(float x, int terminos) {
    float suma = x, arriba = x * x * x, abajo = 6, signo = -1;
    for (int j = 1; j <= terminos; j++) {
        suma += signo * arriba / abajo;
        arriba *= x * x;
        abajo *= (2 * j + 2) * (2 * j + 3);
        signo = -signo;
    }
    return suma;
}
// endregion
