#include <cstdio>

float factor() { return 2.0f; }

__global__ void escalar(float *datos, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        datos[i] *= factor();
    }
}

int main() {
    float *datos;
    cudaMalloc(&datos, 1024 * sizeof(float));
    escalar<<<4, 256>>>(datos, 1024);
    cudaDeviceSynchronize();
    cudaFree(datos);
    std::puts("hecho");
}
