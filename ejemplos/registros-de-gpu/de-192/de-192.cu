#include <cstdio>

// region: kernel
__global__ void __maxnreg__(50) de_192(const float *x, float *y) {
    __shared__ float hoja[HOJA];
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    float v[128];
#pragma unroll
    for (int k = 0; k < 128; ++k)
        v[k] = x[i + k * 4099];
    hoja[threadIdx.x] = v[0];
    __syncthreads();
    float suma = hoja[(threadIdx.x + 1) % blockDim.x];
#pragma unroll
    for (int k = 0; k < 128; ++k)
        suma = suma * 0.999f + v[k] * v[(k * 7 + 1) % 128];
    y[i] = suma;
}
// endregion

int main() {
    cudaFuncAttributes a;
    cudaFuncGetAttributes(&a, de_192);
    int bloques;
    cudaOccupancyMaxActiveBlocksPerMultiprocessor(&bloques, de_192, 192, 0);
    std::printf("%d registros, %zu bytes de memoria compartida: %d bloques de 192, %d warps\n",
                a.numRegs, a.sharedSizeBytes, bloques, bloques * 6);
}
