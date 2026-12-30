#include <cstdio>

// region: kernel
__global__ void usar(int *y) {
    extern __shared__ int hoja[];
    int t = threadIdx.x;
    hoja[t] = t;
    __syncthreads();
    y[t] = hoja[255 - t];
}
// endregion

int main() {
    cudaDeviceProp esta;
    cudaGetDeviceProperties(&esta, 0);
    std::printf("en cada SM                %6zu bytes\n", esta.sharedMemPerMultiprocessor);
    std::printf("para un bloque, de serie  %6zu bytes\n", esta.sharedMemPerBlock);
    std::printf("para un bloque, pidiendo  %6zu bytes\n\n", esta.sharedMemPerBlockOptin);

    int *y;
    cudaMalloc(&y, 256 * sizeof(int));
    // region: pedir
    const std::size_t bytes = 64 * 1024;
    usar<<<1, 256, bytes>>>(y);
    std::printf("64 KiB sin mas:   %s\n", cudaGetErrorString(cudaGetLastError()));
    cudaFuncSetAttribute(usar, cudaFuncAttributeMaxDynamicSharedMemorySize, bytes);
    usar<<<1, 256, bytes>>>(y);
    std::printf("pidiendo permiso: %s\n\n", cudaGetErrorString(cudaGetLastError()));
    // endregion

    std::printf("KiB por bloque   bloques de 256 hilos que caben en un SM\n");
    cudaFuncSetAttribute(usar, cudaFuncAttributeMaxDynamicSharedMemorySize, 99 * 1024);
    for (int kib : {1, 8, 15, 16, 24, 32, 40, 49, 99}) {
        int caben;
        cudaOccupancyMaxActiveBlocksPerMultiprocessor(&caben, usar, 256, kib * 1024);
        std::printf("%14d %9d\n", kib, caben);
    }
    cudaFree(y);
}
