#include <algorithm>
#include <cstdio>
#include <cuda_runtime.h>

constexpr int casillas = 1 << 26;  // 256 MiB de números

// region: lee
__global__ void lee(const int* datos, int* suma) {
    int total = 0;
    for (int i = blockIdx.x * blockDim.x + threadIdx.x; i < casillas; i += gridDim.x * blockDim.x)
        total += datos[i];
    if (total != 0) *suma = total;  // son todos ceros, y nunca se escribe
}
// endregion

int main() {
    cudaDeviceProp gpu;
    cudaGetDeviceProperties(&gpu, 0);
    std::printf("%d cables hasta la memoria\n\n hilos    GB/s\n", gpu.memoryBusWidth);
    int *datos, *suma;
    cudaMalloc(&datos, casillas * sizeof(int));
    cudaMalloc(&suma, sizeof(int));
    cudaMemset(datos, 0, casillas * sizeof(int));
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    struct { int bloques, hilos; } casos[] = {{1, 1}, {1, 32}, {36, 32}, {216, 256}};
    for (auto [bloques, hilos] : casos) {
        float mejor = 1e30f;
        for (int vez = 0; vez < (hilos == 1 ? 1 : 10); vez++) {
            cudaEventRecord(antes);
            lee<<<bloques, hilos>>>(datos, suma);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            mejor = std::min(mejor, ms);
        }
        std::printf("%6d  %6.2f\n", bloques * hilos, casillas * 4.0 / mejor / 1e6);
    }
}
