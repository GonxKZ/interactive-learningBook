#include <cstdio>

// region: todos
__global__ void todos() {
    printf("aquí el hilo %d del bloque %d\n", threadIdx.x, blockIdx.x);
}

int main() {
    todos<<<256, 256>>>();
    cudaDeviceSynchronize();
}
// endregion
