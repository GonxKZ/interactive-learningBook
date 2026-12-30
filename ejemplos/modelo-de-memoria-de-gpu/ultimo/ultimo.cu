#include <cstdio>
#include <cuda/atomic>

namespace cu = cuda;
using Atomica = cu::atomic_ref<int, cu::thread_scope_device>;

const int HILOS = 256, POR_HILO = 64;

// region: kernel
/** Cada bloque suma su trozo. El que acaba el último junta lo de todos. */
template <cu::memory_order Orden>
__global__ void suma_entera(const int *v, int *parciales, int *acabados, long long *total) {
    __shared__ int del_bloque;
    if (threadIdx.x == 0) del_bloque = 0;
    __syncthreads();
    int mia = 0;
    for (int i = 0; i < POR_HILO; ++i) mia += v[(blockIdx.x * HILOS + threadIdx.x) * POR_HILO + i];
    atomicAdd(&del_bloque, mia);
    __syncthreads();
    if (threadIdx.x != 0) return;

    parciales[blockIdx.x] = del_bloque;
    int antes = Atomica(*acabados).fetch_add(1, Orden);
    if (antes != gridDim.x - 1) return;

    long long suma = 0;
    for (int b = 0; b < gridDim.x; ++b) suma += parciales[b];
    *total = suma;
}
// endregion

const int BLOQUES = 4096, N = BLOQUES * HILOS * POR_HILO;

template <cu::memory_order Orden> int fallos(const int *v, int veces) {
    int *parciales, *acabados, mal = 0;
    long long *total, r;
    cudaMalloc(&parciales, BLOQUES * 4);
    cudaMalloc(&acabados, 4);
    cudaMalloc(&total, 8);
    for (int i = 0; i < veces; ++i) {
        cudaMemset(parciales, 0, BLOQUES * 4);
        cudaMemset(acabados, 0, 4);
        suma_entera<Orden><<<BLOQUES, HILOS>>>(v, parciales, acabados, total);
        cudaMemcpy(&r, total, 8, cudaMemcpyDeviceToHost);
        mal += r != N;
    }
    return mal;
}

__global__ void unos(int *v) { v[blockIdx.x * blockDim.x + threadIdx.x] = 1; }

int main() {
    int *v;
    cudaMalloc(&v, N * 4L);
    unos<<<N / 256, 256>>>(v);
    const int VECES = 2000;
    std::printf("sumas equivocadas, de %d\n", VECES);
    std::printf("  con relaxed  %5d\n", fallos<cu::memory_order_relaxed>(v, VECES));
    std::printf("  con acq_rel  %5d\n", fallos<cu::memory_order_acq_rel>(v, VECES));
}
