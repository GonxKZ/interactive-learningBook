#include <cstdio>
#include <cuda_runtime.h>

// Cada hilo suma una pareja de elementos. Sobran hilos en el último bloque: no hacen nada.
__global__ void sumar(const float *a, const float *b, float *c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) {
        c[i] = a[i] + b[i];
    }
}

int main() {
    const int n = 1 << 20;
    const size_t bytes = n * sizeof(float);
    float *a, *b, *c;
    cudaMallocManaged(&a, bytes);
    cudaMallocManaged(&b, bytes);
    cudaMallocManaged(&c, bytes);
    for (int i = 0; i < n; i++) {
        a[i] = 1.0f;
        b[i] = 2.0f * i;
    }

    const int hilos = 256;
    const int bloques = (n + hilos - 1) / hilos;
    sumar<<<bloques, hilos>>>(a, b, c, n);
    cudaError_t error = cudaDeviceSynchronize();
    if (error != cudaSuccess) {
        std::printf("fallo: %s\n", cudaGetErrorString(error));
        return 1;
    }

    cudaDeviceProp propiedades;
    cudaGetDeviceProperties(&propiedades, 0);
    std::printf("%s: %d bloques de %d hilos\n", propiedades.name, bloques, hilos);
    std::printf("c[0] = %.1f, c[%d] = %.1f\n", c[0], n - 1, c[n - 1]);
    cudaFree(a);
    cudaFree(b);
    cudaFree(c);
}
