#include "kernel.cu"
#include "medir.h"
#include <cstdio>

const int BLOQUES = 1 << 18;

int main() {
    int *contador;
    cudaMalloc(&contador, 128);
    std::printf("%-34s%6.2f ms\n", "un kernel vacío", medir([&] { nada<<<BLOQUES, 256>>>(contador); }));
    std::printf("%-34s%6.2f ms\n", "un contador para cada bloque", medir([&] { por_bloque<<<BLOQUES, 256>>>(contador); }));
    std::printf("%-34s%6.2f ms\n", "atomicAdd(contador, 1)", medir([&] { uno_solo<<<BLOQUES, 256>>>(contador); }));
    std::printf("%-34s%6.2f ms\n", "reparte con un contador", medir([&] { reparte<<<BLOQUES, 256>>>(contador, 1, 1); }));
}
