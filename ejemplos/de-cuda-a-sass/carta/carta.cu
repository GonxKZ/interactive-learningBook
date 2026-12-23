#include <cstdio>
#include <vector>

#ifndef ORDEN
#define ORDEN ""
#endif

// region: aviso
#ifndef CON_VALLA
#define AVISO ".acquire.gpu.u32 %0, [%1];"
#else
#define AVISO ".relaxed.gpu.u32 %0, [%1]; fence.acq_rel.gpu;"
#endif
// endregion

// region: leer
__device__ int lee(const int *donde) {
    int valor;
    asm volatile("ld.global" ORDEN ".u32 %0, [%1];" : "=r"(valor) : "l"(donde) : "memory");
    return valor;
}

__device__ int lee_aviso(const int *donde) {
    int valor;
    asm volatile("ld.global" AVISO : "=r"(valor) : "l"(donde) : "memory");
    return valor;
}
// endregion

// region: escribir
__device__ void escribe(int *donde, int valor) {
    asm volatile("st.global.u32 [%0], %1;" : : "l"(donde), "r"(valor) : "memory");
}

__device__ void avisa(int *donde) {
    asm volatile("st.global.release.gpu.u32 [%0], %1;" : : "l"(donde), "r"(1) : "memory");
}
// endregion

constexpr int parejas = 1 << 18, separadas = 64;

__global__ void reparte(int *cartas, int *avisos, const int *lista, int *cuentas) {
    int hilo = blockIdx.x / 2 * blockDim.x + threadIdx.x;
    for (int i = hilo; i < parejas; i += gridDim.x / 2 * blockDim.x) {
        int *carta = cartas + i * separadas;
        if (blockIdx.x % 2 == 0) {
            // region: quien-escribe
            escribe(carta, 1);
            avisa(avisos + i * separadas);
            // endregion
        } else {
            // region: quien-lee
            int antes = lee(carta);
            int cual = lista[lista[lista[i * separadas]]];
            int aviso = lee_aviso(avisos + cual);
            int despues = lee(carta);
            // endregion
            atomicAdd(&cuentas[antes * 4 + aviso * 2 + despues], 1);
        }
    }
}

int main() {
    constexpr int huecos = parejas * separadas, bytes = huecos * sizeof(int);
    int *cartas, *avisos, *lista, *cuentas, total[8] = {};
    std::vector<int> en_orden(huecos);
    for (int i = 0; i < huecos; ++i) en_orden[i] = i;
    cudaMalloc(&cartas, bytes);
    cudaMalloc(&avisos, bytes);
    cudaMalloc(&lista, bytes);
    cudaMalloc(&cuentas, sizeof total);
    cudaMemcpy(lista, en_orden.data(), bytes, cudaMemcpyHostToDevice);
    cudaMemset(cuentas, 0, sizeof total);
    for (int vez = 0; vez < 50; ++vez) {
        cudaMemset(cartas, 0, bytes);
        cudaMemset(avisos, 0, bytes);
        reparte<<<64, 256>>>(cartas, avisos, lista, cuentas);
    }
    cudaMemcpy(total, cuentas, sizeof total, cudaMemcpyDeviceToHost);
    std::printf("antes  aviso  después       veces\n");
    for (int i = 0; i < 8; ++i)
        if (total[i] > 0) std::printf("%5d  %5d  %7d  %10d\n", i >> 2, i >> 1 & 1, i & 1, total[i]);
}
