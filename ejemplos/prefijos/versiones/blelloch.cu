#include "tesela.h"

// region: sitio
template <bool RELLENO>
__device__ int sitio(int i) {
    return RELLENO ? i + i / 32 : i;
}
// endregion

// region: kernel
template <bool RELLENO>
__global__ void blelloch(const int *datos, int *salida) {
    __shared__ int s[TESELA + TESELA / 32];
    int t = threadIdx.x, inicio = blockIdx.x * TESELA;
    int uno = sitio<RELLENO>(t), otro = sitio<RELLENO>(t + TESELA / 2);
    s[uno] = datos[inicio + t];
    s[otro] = datos[inicio + t + TESELA / 2];
    // region: subir
    for (int d = 1; d < TESELA; d *= 2) {
        __syncthreads();
        if (t < TESELA / (2 * d)) {
            int i = 2 * d * t + d - 1;
            s[sitio<RELLENO>(i + d)] += s[sitio<RELLENO>(i)];
        }
    }
    __syncthreads();
    // endregion
    // region: bajar
    if (t == 0) s[sitio<RELLENO>(TESELA - 1)] = 0;
    for (int d = TESELA / 2; d > 0; d /= 2) {
        __syncthreads();
        if (t < TESELA / (2 * d)) {
            int i = 2 * d * t + d - 1;
            int izquierda = s[sitio<RELLENO>(i)];
            s[sitio<RELLENO>(i)] = s[sitio<RELLENO>(i + d)];
            s[sitio<RELLENO>(i + d)] += izquierda;
        }
    }
    __syncthreads();
    // endregion
    salida[inicio + t] = s[uno];
    salida[inicio + t + TESELA / 2] = s[otro];
}
// endregion
