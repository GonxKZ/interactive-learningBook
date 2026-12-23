#include <cstdio>
#include <cstdlib>

// region: pide
__global__ void pide(int bytes, bool suelta, int *sin_nada) {
    char *mio = static_cast<char *>(malloc(bytes));
    if (mio == nullptr) {
        atomicAdd(sin_nada, 1);
        return;
    }
    mio[0] = 1;
    if (suelta) free(mio);
}
// endregion

int main(int, char **valores) {
    int bytes = std::atoi(valores[1]);
    bool suelta = std::atoi(valores[2]);
    std::size_t monton = std::atol(valores[3]);
    // region: tamano
    if (monton > 0) cudaDeviceSetLimit(cudaLimitMallocHeapSize, monton);
    cudaDeviceGetLimit(&monton, cudaLimitMallocHeapSize);
    // endregion
    std::printf("montón de %zu bytes, 16384 hilos piden %d\n", monton, bytes);
    int *x;
    cudaMalloc(&x, sizeof *x);
    for (int vez = 1; vez <= 3; ++vez) {
        int sin_nada = 0;
        cudaMemset(x, 0, sizeof *x);
        pide<<<64, 256>>>(bytes, suelta, x);
        cudaError_t error = cudaMemcpy(&sin_nada, x, sizeof sin_nada, cudaMemcpyDeviceToHost);
        std::printf("  kernel %d: %5d hilos sin nada, %s\n", vez, sin_nada, cudaGetErrorString(error));
    }
}
