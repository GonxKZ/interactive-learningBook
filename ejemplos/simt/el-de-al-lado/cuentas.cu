#include <cstdio>

// region: kernel
__global__ void solo_cuentas(int *mio, int *leido) {
    __shared__ int hoja[32];
    int carril = threadIdx.x;
    hoja[carril] = -1;
    __syncthreads();

    float x = carril;
#pragma unroll 1
    for (int k = 0; k < carril % 4 * 1000; ++k)
        x = x * 1.0001f + 0.5f;
    int numero = x;

    hoja[carril] = numero;
    leido[carril] = hoja[(carril + 1) % 32];
    mio[carril] = numero;
}
// endregion

int main() {
    int *mios, *leidos, mio[32], leido[32];
    cudaMalloc(&mios, sizeof mio);
    cudaMalloc(&leidos, sizeof leido);
    solo_cuentas<<<1, 32>>>(mios, leidos);
    cudaMemcpy(mio, mios, sizeof mio, cudaMemcpyDeviceToHost);
    cudaMemcpy(leido, leidos, sizeof leido, cudaMemcpyDeviceToHost);
    int bien = 0;
    for (int t = 0; t < 32; ++t) {
        if (leido[t] == mio[(t + 1) % 32]) ++bien;
    }
    std::printf("de los 32, leen bien %d\n", bien);
    cudaFree(mios);
    cudaFree(leidos);
}
