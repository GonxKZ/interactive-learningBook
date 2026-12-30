#include <algorithm>
#include <cstdio>
#include <cuda/atomic>

namespace cu = cuda;
using Atomica = cu::atomic_ref<int, cu::thread_scope_device>;
const int VECES = 256;

__device__ int corriente(int *p) {
    int v;
    asm volatile("ld.global.u32 %0, [%1];" : "=r"(v) : "l"(p) : "memory");
    return v;
}
__device__ int relajada(int *p) { return Atomica(*p).load(cu::memory_order_relaxed); }
__device__ int con_acquire(int *p) { return Atomica(*p).load(cu::memory_order_acquire); }

/** Un solo hilo repite `hacer` 256 veces. `s` es siempre 0, pero cada vuelta depende de la anterior. */
template <class Hacer> __global__ void repite(int *m, long long *ciclos, Hacer hacer) {
    int s = corriente(m) + corriente(m + 32);
    long long antes = clock64();
    for (int i = 0; i < VECES; ++i) s = hacer(m + s);
    *ciclos = clock64() - antes + s;
}

template <class Hacer> void fila(const char *nombre, Hacer hacer) {
    int *m;
    long long *ciclos, h, mejor = 1LL << 60;
    cudaMalloc(&m, 256);
    cudaMalloc(&ciclos, 8);
    cudaMemset(m, 0, 256);
    for (int vez = 0; vez < 50; ++vez) {
        repite<<<1, 1>>>(m, ciclos, hacer);
        cudaMemcpy(&h, ciclos, 8, cudaMemcpyDeviceToHost);
        mejor = std::min(mejor, h);
    }
    std::printf("%-34s%6.0f ciclos\n", nombre, double(mejor) / VECES);
}

int main() {
    fila("__threadfence_block", [] __device__(int *p) { __threadfence_block(); return 0; });
    fila("__threadfence", [] __device__(int *p) { __threadfence(); return 0; });
    fila("__threadfence_system", [] __device__(int *p) { __threadfence_system(); return 0; });
    std::printf("\n");
    fila("leer x", [] __device__(int *p) { return corriente(p); });
    fila("leer x con relaxed", [] __device__(int *p) { return relajada(p); });
    fila("leer x con acquire", [] __device__(int *p) { return con_acquire(p); });
    std::printf("\n");
    fila("leer x con relaxed, y después y", [] __device__(int *p) { return corriente(p + 32 + relajada(p)); });
    fila("leer x con acquire, y después y", [] __device__(int *p) { return corriente(p + 32 + con_acquire(p)); });
}
