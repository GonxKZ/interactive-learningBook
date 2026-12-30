#include <cstdio>

// region: kernel
__global__ void mirando(const volatile int *dato, int *mio, int *leido) {
    __shared__ int hoja[32];
    int carril = threadIdx.x;
    hoja[carril] = -1;
    __syncthreads();

    int numero = 0;
#ifndef DESPLEGAR
#pragma unroll 1
#endif
    for (int k = 0; k <= carril % 4; ++k)
        numero += *dato;

    hoja[carril] = numero;
    leido[carril] = hoja[(carril + 1) % 32];
    mio[carril] = numero;
}
// endregion

int main() {
    int *dato, *mios, *leidos, mio[32], leido[32];
    cudaMalloc(&dato, sizeof(int));
    cudaMalloc(&mios, sizeof mio);
    cudaMalloc(&leidos, sizeof leido);
    cudaMemset(dato, 1, sizeof(int));
    mirando<<<1, 32>>>(dato, mios, leidos);
    cudaMemcpy(mio, mios, sizeof mio, cudaMemcpyDeviceToHost);
    cudaMemcpy(leido, leidos, sizeof leido, cudaMemcpyDeviceToHost);
    int bien = 0;
    for (int t = 0; t < 32; ++t)
        if (leido[t] == mio[(t + 1) % 32]) ++bien;
    std::printf("de los 32, leen bien %d\n", bien);
    cudaFree(dato);
    cudaFree(mios);
    cudaFree(leidos);
}
