#include <cstddef>

__global__ void ocupar(long long ciclos, char *memoria) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
    memoria[0] = 1;
}

int main() {
    const size_t BYTES = 16 << 20;
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    // region: bucle
    for (int paso = 0; paso < 100; ++paso) {
        char *apuntes;
        cudaMalloc(&apuntes, BYTES);
        ocupar<<<1, 1, 0, cola>>>(5'000'000, apuntes);  // unos 2 ms
        cudaFree(apuntes);
    }
    // endregion
    cudaStreamSynchronize(cola);
}
