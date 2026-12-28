#include "cerrojo.cu"
#include <cstdio>

int main() {
    int *cerrojo, *total, resultado;
    cudaMalloc(&cerrojo, 4);
    cudaMalloc(&total, 4 + BLOQUES * 4);
    cudaMemset(cerrojo, 0, 4);
    cudaMemset(total, 0, 4);
    suma<<<BLOQUES, 1>>>(cerrojo, total, total + 1);
    cudaMemcpy(&resultado, total, 4, cudaMemcpyDeviceToHost);
    std::printf("total = %d\n", resultado);
}
