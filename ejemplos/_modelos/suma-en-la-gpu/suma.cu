#include <cstdio>

// Cada hilo de la tarjeta suma una sola posición.
__global__ void sumar(const int *a, const int *b, int *c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    // Sobran hilos en el último bloque: los que caen fuera no hacen nada.
    if (i < n) {
        c[i] = a[i] + b[i];
    }
}

int main() {
    const int n = 1000;
    int *a, *b, *c;
    // Memoria que ven el procesador y la tarjeta; el controlador la mueve cuando hace falta.
    cudaMallocManaged(&a, n * sizeof(int));
    cudaMallocManaged(&b, n * sizeof(int));
    cudaMallocManaged(&c, n * sizeof(int));
    for (int i = 0; i < n; ++i) {
        a[i] = i;
        b[i] = 2 * i;
    }
    const int porBloque = 256;
    sumar<<<(n + porBloque - 1) / porBloque, porBloque>>>(a, b, c, n);
    cudaError_t error = cudaDeviceSynchronize();
    if (error != cudaSuccess) {
        std::printf("error: %s\n", cudaGetErrorString(error));
        return 1;
    }
    int fallos = 0;
    for (int i = 0; i < n; ++i) {
        if (c[i] != 3 * i) ++fallos;
    }
    std::printf("%d sumas, %d fallos\n", n, fallos);
    cudaFree(a);
    cudaFree(b);
    cudaFree(c);
}
