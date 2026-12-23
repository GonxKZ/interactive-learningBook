#include "tesela.h"

// region: kernel
__global__ void hillis_y_steele(const int *datos, int *salida) {
    __shared__ int s[2][TESELA];
    int t = threadIdx.x, inicio = blockIdx.x * TESELA, cara = 0;
    s[0][t] = t > 0 ? datos[inicio + t - 1] : 0;
    __syncthreads();
    for (int d = 1; d < TESELA; d *= 2) {
        s[1 - cara][t] = s[cara][t] + (t >= d ? s[cara][t - d] : 0);
        cara = 1 - cara;
        __syncthreads();
    }
    salida[inicio + t] = s[cara][t];
}
// endregion
