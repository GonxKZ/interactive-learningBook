#include <cstdio>
#include <cuda/atomic>

namespace cu = cuda;
using Atomica = cu::atomic_ref<int, cu::thread_scope_device>;

/** Cada carta tiene una línea de caché para ella sola, y así ninguna trae a otra. */
struct alignas(128) Carta { int texto; };

const unsigned BLOQUES = 512, HILOS = 256, N = BLOQUES / 2 * HILOS;
const int VUELTAS = 1000;

// region: manda
/** Quien escribe lo hace bien. Cuando se ve el aviso, la carta ya está. */
__device__ void manda(Carta *cartas, int *avisos, unsigned i, int v) {
    cartas[i].texto = v;
    Atomica(avisos[i * 1009 % N]).store(v, cu::memory_order_release);
}
// endregion

// region: recoge
/** El aviso se mira con un atómico, y la carta, como cualquier variable. */
template <cu::memory_order Orden> __device__ void recoge(Carta *cartas, int *avisos, unsigned i, int *visto) {
    int aviso = Atomica(avisos[i * 1009 % N]).load(Orden);
    int texto = cartas[i].texto;
    visto[2 * i] = aviso;
    visto[2 * i + 1] = texto;
}
// endregion

/** Los bloques pares mandan y los impares recogen. */
template <cu::memory_order Orden> __global__ void correo(Carta *cartas, int *avisos, int *visto, int v) {
    unsigned i = blockIdx.x / 2 * HILOS + threadIdx.x;
    if (blockIdx.x % 2 == 0) manda(cartas, avisos, i, v);
    else recoge<Orden>(cartas, avisos, (i * 7919 + v * 40503u) % N, visto);
}

__global__ void cuenta(const int *visto, unsigned long long *cuantas, int v) {
    unsigned i = blockIdx.x * HILOS + threadIdx.x;
    if (visto[2 * i] == v) atomicAdd(&cuantas[visto[2 * i + 1] == v], 1ull);
}

template <cu::memory_order Orden> void prueba(const char *nombre) {
    Carta *cartas;
    int *avisos, *visto;
    unsigned long long *cuantas, r[2];
    cudaMalloc(&cartas, N * sizeof(Carta));
    cudaMalloc(&avisos, N * 4);
    cudaMalloc(&visto, N * 8);
    cudaMalloc(&cuantas, 16);
    cudaMemset(cartas, 0, N * sizeof(Carta));
    cudaMemset(avisos, 0, N * 4);
    cudaMemset(cuantas, 0, 16);
    for (int v = 1; v <= VUELTAS; ++v) {
        correo<Orden><<<BLOQUES, HILOS>>>(cartas, avisos, visto, v);
        cuenta<<<BLOQUES / 2, HILOS>>>(visto, cuantas, v);
    }
    cudaMemcpy(r, cuantas, 16, cudaMemcpyDeviceToHost);
    std::printf("%-26s%11llu%11llu\n", nombre, r[1], r[0]);
}

int main() {
    std::printf("con el aviso puesto, la carta es  nueva      vieja\n");
    prueba<cu::memory_order_relaxed>("aviso leído con relaxed");
    prueba<cu::memory_order_acquire>("aviso leído con acquire");
}
