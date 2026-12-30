#include "tesela.h"

// region: sitio
template <int CADA>  // cada cuántos números se deja un hueco; con 0 no se deja ninguno
__device__ int sitio(int i) {
    if constexpr (CADA == 0) return i;
    else return i + i / CADA;
}
// endregion

// region: kernel
template <int CADA>
__global__ void blelloch(const int *datos, int *salida) {
    __shared__ int s[TESELA + TESELA / 32];
    int t = threadIdx.x, inicio = blockIdx.x * TESELA;
    int uno = sitio<CADA>(t), otro = sitio<CADA>(t + TESELA / 2);
    s[uno] = datos[inicio + t];
    s[otro] = datos[inicio + t + TESELA / 2];
    // region: subir
    for (int d = 1; d < TESELA; d *= 2) {
        __syncthreads();
        if (t < TESELA / (2 * d)) {
            int i = 2 * d * t + d - 1;
            s[sitio<CADA>(i + d)] += s[sitio<CADA>(i)];
        }
    }
    __syncthreads();
    // endregion
    // region: bajar
    if (t == 0) s[sitio<CADA>(TESELA - 1)] = 0;
    for (int d = TESELA / 2; d > 0; d /= 2) {
        __syncthreads();
        if (t < TESELA / (2 * d)) {
            int i = 2 * d * t + d - 1;
            int izquierda = s[sitio<CADA>(i)];
            s[sitio<CADA>(i)] = s[sitio<CADA>(i + d)];
            s[sitio<CADA>(i + d)] += izquierda;
        }
    }
    __syncthreads();
    // endregion
    salida[inicio + t] = s[uno];
    salida[inicio + t + TESELA / 2] = s[otro];
}
// endregion
