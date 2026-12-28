#include "kernel.cu"
#include "medir.h"
#include <cstdio>

const int BLOQUES = 1 << 18, HILOS = BLOQUES * 256;

int main() {
    int *contadores;
    cudaMalloc(&contadores, HILOS * 4L);
    cudaMemset(contadores, 0, HILOS * 4L);
    std::printf("%d sumas\n\ncontadores   juntos   uno por línea\n", HILOS);
    for (int cuantos : {1, 2, 4, 8, 32, 128, 1024, 16384, 1 << 20}) {
        float juntos = medir([&] { reparte<<<BLOQUES, 256>>>(contadores, cuantos, 1); });
        float sueltos = medir([&] { reparte<<<BLOQUES, 256>>>(contadores, cuantos, 32); });
        std::printf("%10d%6.1f ms%13.1f ms\n", cuantos, juntos, sueltos);
    }
}
