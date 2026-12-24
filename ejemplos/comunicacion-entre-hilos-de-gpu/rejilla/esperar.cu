#include <cstdio>
#include <cstdlib>

// region: kernel
/** Los bloques esperan a que el último les dé la salida. */
__global__ void esperan_al_ultimo(volatile int *salida) {
    if (blockIdx.x == gridDim.x - 1 && threadIdx.x == 0) *salida = 1;
    while (*salida == 0) { }
}
// endregion

int main(int, char **argumentos) {
    int bloques = std::atoi(argumentos[1]), *salida;
    cudaMalloc(&salida, 4);
    cudaMemset(salida, 0, 4);
    esperan_al_ultimo<<<bloques, 256>>>(salida);
    cudaDeviceSynchronize();
    std::printf("con %d bloques, acaba\n", bloques);
}
