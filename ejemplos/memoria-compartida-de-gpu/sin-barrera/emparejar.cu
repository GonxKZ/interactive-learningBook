#include <cstdio>

// region: kernel
__global__ void avisar(int *y) {
    __shared__ int hoja[64];
    int t = threadIdx.x;
    hoja[t] = 1;
    if (t < 32) {
        __syncthreads();
        hoja[t] = 2;
    }
    __syncthreads();
    y[t] = hoja[63 - t];
}
// endregion

int main() {
    int *y, salida[64], cuantos[3] = {};
    cudaMalloc(&y, sizeof salida);
    avisar<<<1, 64>>>(y);
    std::printf("%s\n", cudaGetErrorString(cudaMemcpy(salida, y, sizeof salida, cudaMemcpyDeviceToHost)));
    for (int t = 32; t < 64; ++t) ++cuantos[salida[t]];
    std::printf("el segundo warp ha leido %d unos y %d doses\n", cuantos[1], cuantos[2]);
    cudaFree(y);
}
