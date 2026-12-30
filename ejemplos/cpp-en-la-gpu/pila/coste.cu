#include <cstdio>

__global__ void nada() {}

long libre() {
    std::size_t libre, total;
    cudaMemGetInfo(&libre, &total);
    return libre;
}

int main() {
    int sm;
    cudaDeviceGetAttribute(&sm, cudaDevAttrMultiProcessorCount, 0);
    std::printf("%d SM x 48 warps x 32 hilos = %d hilos\n", sm, sm * 48 * 32);
    nada<<<1, 1>>>();
    long antes = libre();
    for (int pila : {4096, 32768, 65536, 131072, 262144}) {
        cudaError_t error = cudaDeviceSetLimit(cudaLimitStackSize, pila);
        if (error) std::printf("%6d bytes por hilo: %s\n", pila, cudaGetErrorString(error));
        else std::printf("%6d bytes por hilo: %4ld MiB menos libres\n", pila, (antes - libre()) >> 20);
    }
}
