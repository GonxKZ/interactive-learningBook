#include <cstdio>

__global__ void calcular(float x, float *resultado) {
    *resultado = x * x - 1;
}

int main() {
    float *en_la_gpu;
    float copia = 0;
    cudaMalloc(&en_la_gpu, sizeof(float));
    calcular<<<1, 1>>>(1.0008f, en_la_gpu);
    cudaError_t error = cudaGetLastError();
    if (error == cudaSuccess) {
        error = cudaMemcpy(&copia, en_la_gpu, sizeof(float), cudaMemcpyDeviceToHost);
    }
    if (error != cudaSuccess) {
        std::fprintf(stderr, "%s\n", cudaGetErrorString(error));
        return 1;
    }
    std::printf("x * x - 1: %.10f\n", copia);
    cudaFree(en_la_gpu);
}
