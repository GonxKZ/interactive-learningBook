#include <cstdio>

// region: kernel
/** El carril 0 lee un número y se lo pasa a los otros 31. */
__global__ void pasa_el_numero(const int *dato, int *copia) {
    int carril = threadIdx.x, x = 0;
    if (carril == 0) {
        x = *dato;
        __syncthreads();
    }
    copia[carril] = __shfl_sync(0xffffffff, x, 0);
}
// endregion

int main() {
    int *dato, *copia, en_cpu[32];
    cudaMalloc(&dato, 4);
    cudaMalloc(&copia, sizeof en_cpu);
    cudaMemset(dato, 7, 4);
    pasa_el_numero<<<1, 32>>>(dato, copia);
    cudaMemcpy(en_cpu, copia, sizeof en_cpu, cudaMemcpyDeviceToHost);
    std::printf("al carril 31 le ha llegado %d\n", en_cpu[31]);
}
