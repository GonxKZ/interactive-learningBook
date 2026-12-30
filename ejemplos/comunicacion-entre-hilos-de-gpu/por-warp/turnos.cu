#include <cooperative_groups.h>

namespace cg = cooperative_groups;

// region: directo
/** Copia en `pares` los números pares, uno detrás de otro. `fin` cuenta cuántos hay ya. */
__global__ void aparta_pares(const int *x, int *pares, int *fin) {
    int mio = x[blockIdx.x * blockDim.x + threadIdx.x];
    if (mio % 2 == 0) pares[atomicAdd(fin, 1)] = mio;
}
// endregion

// region: grupo
/** Un sitio para cada hilo que llega aquí a la vez, con un solo atómico para todos. */
__device__ int coge_sitio(int *fin) {
    auto juntos = cg::coalesced_threads();
    int primero = 0;
    if (juntos.thread_rank() == 0) primero = atomicAdd(fin, juntos.size());
    return juntos.shfl(primero, 0) + juntos.thread_rank();
}
// endregion

__global__ void aparta_pares_juntos(const int *x, int *pares, int *fin) {
    int mio = x[blockIdx.x * blockDim.x + threadIdx.x];
    if (mio % 2 == 0) pares[coge_sitio(fin)] = mio;
}

/** Lo mismo, con una dirección que el compilador no sabe que es siempre la misma. */
__global__ void aparta_pares_sueltos(const int *x, int *pares, int *fin, int cuantos) {
    int i = blockIdx.x * blockDim.x + threadIdx.x, mio = x[i];
    if (mio % 2 == 0) pares[atomicAdd(&fin[i % cuantos], 1)] = mio;
}
