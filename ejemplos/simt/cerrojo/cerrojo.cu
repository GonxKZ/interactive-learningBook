#include <cstdio>

// region: kernel
__global__ void contar(int *cerrojo, int *cuenta) {
    while (atomicCAS(cerrojo, 0, 1) != 0) {
    }
    *cuenta = *cuenta + 1;
    __threadfence();
    atomicExch(cerrojo, 0);
}
// endregion

int main() {
    int *cerrojo, *en_la_gpu, cuenta;
    cudaMalloc(&cerrojo, sizeof(int));
    cudaMalloc(&en_la_gpu, sizeof(int));
    cudaMemset(cerrojo, 0, sizeof(int));
    cudaMemset(en_la_gpu, 0, sizeof(int));
    contar<<<1, 32>>>(cerrojo, en_la_gpu);
    cudaMemcpy(&cuenta, en_la_gpu, sizeof(int), cudaMemcpyDeviceToHost);
    std::printf("cuenta = %d\n", cuenta);
    cudaFree(cerrojo);
    cudaFree(en_la_gpu);
}
