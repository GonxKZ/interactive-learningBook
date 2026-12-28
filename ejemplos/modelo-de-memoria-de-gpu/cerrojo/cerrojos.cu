#include <cstdio>
#include <cuda/atomic>

namespace cu = cuda;
template <cu::thread_scope S = cu::thread_scope_device> using Atomica = cu::atomic_ref<int, S>;
const int BLOQUES = 32, VECES = 3125;

struct SinVallas {
    static __device__ void coger(int *c) { while (atomicCAS(c, 0, 1) != 0) {} }
    static __device__ void soltar(int *c) { atomicExch(c, 0); }
    static __device__ void suma(int *t) { *t += 1; }
};

// region: vallas
struct VallasDeBloque : SinVallas {
    static __device__ void coger(int *c) { SinVallas::coger(c); __threadfence_block(); }
    static __device__ void soltar(int *c) { __threadfence_block(); SinVallas::soltar(c); }
};
struct VallasDeGpu : SinVallas {
    static __device__ void coger(int *c) { SinVallas::coger(c); __threadfence(); }
    static __device__ void soltar(int *c) { __threadfence(); SinVallas::soltar(c); }
};
// endregion

/** El cerrojo, sin vallas. Lo que cambia es cómo se toca el total. */
struct TotalVolatile : SinVallas {
    static __device__ void suma(int *t) { *(volatile int *)t = *(volatile int *)t + 1; }
};

// region: orden
struct CogerYSoltar : SinVallas {
    static __device__ void coger(int *c) {
        int libre = 0;
        while (!Atomica<>(*c).compare_exchange_weak(libre, 1, cu::memory_order_acquire, cu::memory_order_relaxed))
            libre = 0;
    }
    static __device__ void soltar(int *c) { Atomica<>(*c).store(0, cu::memory_order_release); }
};
// endregion

template <class Cerrojo> __global__ void suma(int *cerrojo, int *total) {
    for (int i = 0; i < VECES; ++i) {
        Cerrojo::coger(cerrojo);
        Cerrojo::suma(total);
        Cerrojo::soltar(cerrojo);
    }
}

/** `lejos` es la distancia entre el cerrojo y el total, en enteros. En una línea caben 32. */
template <class Cerrojo> void prueba(const char *nombre, int lejos) {
    int *m, total;
    float ms;
    cudaEvent_t antes, despues;
    cudaMalloc(&m, 1 << 20);
    cudaMemset(m, 0, 1 << 20);
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    cudaEventRecord(antes);
    suma<Cerrojo><<<BLOQUES, 1>>>(m, m + lejos);
    cudaEventRecord(despues);
    cudaEventSynchronize(despues);
    cudaEventElapsedTime(&ms, antes, despues);
    cudaMemcpy(&total, m + lejos, 4, cudaMemcpyDeviceToHost);
    std::printf("%-20s%8d%8.1f ms\n", nombre, total, ms);
    cudaFree(m);
}
