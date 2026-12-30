#include "hip/hip_runtime.h"
#include <cstdio>
#include <vector>

// region: kernel
__global__ void con_32(const int *datos, int *total) {
    int carril = threadIdx.x % warpSize;
    int mia = datos[blockIdx.x * blockDim.x + threadIdx.x];
    for (int d = 16; d > 0; d /= 2)
        mia += __shfl_xor_sync(0xffffffff, mia, d);
    if (carril == 0) atomicAdd(total, mia);
}
// endregion

int main() {
    const int cuantos = 65536;
    std::vector<int> unos(cuantos, 1);
    int *datos, *total, suma;
    hipMalloc(&datos, cuantos * sizeof(int));
    hipMalloc(&total, sizeof(int));
    hipMemcpy(datos, unos.data(), cuantos * sizeof(int), hipMemcpyHostToDevice);
    hipMemset(total, 0, sizeof(int));
    con_32<<<cuantos / 256, 256>>>(datos, total);
    hipMemcpy(&suma, total, sizeof(int), hipMemcpyDeviceToHost);
    std::printf("suma: %d\n", suma);
    hipFree(datos);
    hipFree(total);
}
