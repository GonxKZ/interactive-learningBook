// El aviso en una GPU, sin vallas y con ellas. Cada hilo escribe su
// pareja y mira la de otro, que casi siempre está en otro bloque.
#include <cuda/atomic>
#include <cstdio>
#include <cstdlib>

namespace cu = cuda;
template <class T>
using Atomica = cu::atomic_ref<T, cu::thread_scope_device>;

constexpr unsigned BLOQUES = 256, HILOS = 256, PAREJAS = BLOQUES * HILOS;
constexpr unsigned LEJOS = 4;  // enteros entre una variable y otra
constexpr int VECES = 2000;

enum Valla { NINGUNA, DEL_BLOQUE, DE_LA_GPU };

// region: valla
template <Valla CUAL>
__device__ void valla(cu::memory_order orden) {
    if constexpr (CUAL == DEL_BLOQUE)
        cu::atomic_thread_fence(orden, cu::thread_scope_block);
    if constexpr (CUAL == DE_LA_GPU)
        cu::atomic_thread_fence(orden, cu::thread_scope_device);
}
// endregion

// region: parejas
template <Valla CUAL>
__device__ void avisa(int* x, int* y, int vuelta) {
    Atomica<int>(*x).store(vuelta, cu::memory_order_relaxed);
    valla<CUAL>(cu::memory_order_release);
    Atomica<int>(*y).store(vuelta, cu::memory_order_relaxed);
}

template <Valla CUAL>
__device__ int mira(int* x, int* y, int vuelta) {
    int r1 = Atomica<int>(*y).load(cu::memory_order_relaxed);
    valla<CUAL>(cu::memory_order_acquire);
    int r2 = Atomica<int>(*x).load(cu::memory_order_relaxed);
    return 2 * (r1 == vuelta) + (r2 == vuelta);
}
// endregion

template <Valla CUAL>
__global__ void prueba(int* x, int* y, unsigned long long* finales,
                       int vuelta) {
    auto dato = [=](unsigned i) { return x + i * LEJOS; };
    auto aviso = [=](unsigned i) {
        return y + i * 1009 % PAREJAS * LEJOS;  // el dato 0 y el aviso 0
    };                                          // no van seguidos
    unsigned yo = blockIdx.x * HILOS + threadIdx.x;
    unsigned otro = (yo * 7919 + vuelta * 40503u) % PAREJAS;
    int visto;
    if (yo % 2 == 0) {
        avisa<CUAL>(dato(yo), aviso(yo), vuelta);
        visto = mira<CUAL>(dato(otro), aviso(otro), vuelta);
    } else {
        visto = mira<CUAL>(dato(otro), aviso(otro), vuelta);
        avisa<CUAL>(dato(yo), aviso(yo), vuelta);
    }
    atomicAdd(&finales[visto], 1ull);
}

template <Valla CUAL>
void corre(const char* nombre) {
    int *x, *y;
    unsigned long long *finales, salen[4];
    size_t bytes = PAREJAS * LEJOS * sizeof(int);
    cudaMalloc(&x, bytes);
    cudaMalloc(&y, bytes);
    cudaMalloc(&finales, sizeof salen);
    cudaMemset(x, 0, bytes);
    cudaMemset(y, 0, bytes);
    cudaMemset(finales, 0, sizeof salen);
    for (int vuelta = 1; vuelta <= VECES; ++vuelta)
        prueba<CUAL><<<BLOQUES, HILOS>>>(x, y, finales, vuelta);
    cudaMemcpy(salen, finales, sizeof salen, cudaMemcpyDeviceToHost);
    if (cudaError_t fallo = cudaGetLastError(); fallo != cudaSuccess) {
        printf("%s\n", cudaGetErrorString(fallo));
        exit(1);
    }
    printf("%-16s", nombre);
    for (auto veces : salen) printf("%11llu", veces);
    printf("\n");
    cudaFree(x), cudaFree(y), cudaFree(finales);
}

int main() {
    printf("%u avisos      ni uno ni otro  solo dato", PAREJAS * VECES);
    printf("  solo aviso  los dos\n");
    corre<NINGUNA>("sin vallas");
    corre<DEL_BLOQUE>("en el bloque");
    corre<DE_LA_GPU>("en toda la GPU");
}
