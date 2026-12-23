#include <cstdio>

__device__ __noinline__ int bajar(int nivel) {
    volatile int suyo = nivel;
    return nivel == 0 ? 0 : bajar(nivel - 1) + suyo;
}

__global__ void recorrer(int *sale) {
    sale[threadIdx.x] = bajar(2);
}

size_t libre() {
    size_t queda, total;
    cudaMemGetInfo(&queda, &total);
    return queda;
}

int main() {
    int *sale;
    size_t de_serie;
    cudaMalloc(&sale, 32 * sizeof(int));
    recorrer<<<1, 32>>>(sale);
    cudaDeviceSynchronize();
    cudaDeviceGetLimit(&de_serie, cudaLimitStackSize);
    const size_t antes = libre();
    std::printf("de serie, %zu bytes de pila por hilo\n", de_serie);
    // region: pedir
    for (size_t bytes : {4096, 16384}) {
        cudaDeviceSetLimit(cudaLimitStackSize, bytes);
        recorrer<<<1, 32>>>(sale);
        cudaDeviceSynchronize();
        std::printf("con %5zu, la GPU tiene %zu bytes libres menos\n",
                    bytes, antes - libre());
    }
    // endregion
    cudaFree(sale);
}
