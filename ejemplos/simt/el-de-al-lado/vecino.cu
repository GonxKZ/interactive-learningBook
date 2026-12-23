#include <cstdio>

// region: kernel
__global__ void vecino(int *contador, int *mio, int *leido) {
    __shared__ int hoja[32];
    int carril = threadIdx.x;
    hoja[carril] = -1;
    __syncthreads();

    int numero = 0;
    for (int k = 0; k <= carril % 4; ++k)
        numero = atomicAdd(contador, 1);

    hoja[carril] = numero;
#ifdef ESPERAR
    __syncwarp();
#endif
    leido[carril] = hoja[(carril + 1) % 32];
    mio[carril] = numero;
}
// endregion

int main() {
    int *contador, *mios, *leidos, mio[32], leido[32];
    cudaMalloc(&contador, sizeof(int));
    cudaMalloc(&mios, sizeof mio);
    cudaMalloc(&leidos, sizeof leido);
    cudaMemset(contador, 0, sizeof(int));
    vecino<<<1, 32>>>(contador, mios, leidos);
    cudaMemcpy(mio, mios, sizeof mio, cudaMemcpyDeviceToHost);
    cudaMemcpy(leido, leidos, sizeof leido, cudaMemcpyDeviceToHost);
    int bien = 0;
    for (int t = 0; t < 32; ++t) {
        if (t < 8)
            std::printf("carril %d: el vecino tiene el %2d y lee %2d\n", t,
                        mio[t + 1], leido[t]);
        if (leido[t] == mio[(t + 1) % 32]) ++bien;
    }
    std::printf("...\nde los 32, leen bien %d\n", bien);
    cudaFree(contador);
    cudaFree(mios);
    cudaFree(leidos);
}
