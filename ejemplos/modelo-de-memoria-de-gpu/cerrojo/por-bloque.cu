#include "cerrojo.cu"
#include <cstdio>

int main() {
    int *cerrojo, *total, *ultimo, resultado, ultimos[BLOQUES];
    cudaMalloc(&cerrojo, 4);
    cudaMalloc(&total, 4);
    cudaMalloc(&ultimo, sizeof ultimos);
    cudaMemset(cerrojo, 0, 4);
    cudaMemset(total, 0, 4);
    suma<<<BLOQUES, 1>>>(cerrojo, total, ultimo);
    cudaMemcpy(&resultado, total, 4, cudaMemcpyDeviceToHost);
    cudaMemcpy(ultimos, ultimo, sizeof ultimos, cudaMemcpyDeviceToHost);
    std::printf("lo último que ha escrito cada bloque\n");
    for (int i = 0; i < BLOQUES; ++i) std::printf("%6d%s", ultimos[i], i % 8 == 7 ? "\n" : "");
    std::printf("total = %d\n", resultado);
}
