#include <cstdio>

// region: kernel
__global__ void de_bloque(int *total) { atomicAdd_block(total, 1); }
__global__ void de_gpu(int *total) { atomicAdd(total, 1); }
// endregion

const int BLOQUES = 100000, HILOS = 256;

template <class Kernel> void prueba(const char *nombre, Kernel kernel) {
    int *total, r;
    cudaMalloc(&total, 4);
    cudaMemset(total, 0, 4);
    kernel(total);
    cudaMemcpy(&r, total, 4, cudaMemcpyDeviceToHost);
    std::printf("%-18s%10d de %d\n", nombre, r, BLOQUES * HILOS);
}

int main() {
    prueba("atomicAdd_block", [](int *t) { de_bloque<<<BLOQUES, HILOS>>>(t); });
    prueba("atomicAdd", [](int *t) { de_gpu<<<BLOQUES, HILOS>>>(t); });
}
