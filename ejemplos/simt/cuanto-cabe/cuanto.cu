#include <cstdio>

int main() {
    cudaDeviceProp p;
    cudaGetDeviceProperties(&p, 0);
    int bloques;
    cudaDeviceGetAttribute(
        &bloques, cudaDevAttrMaxBlocksPerMultiprocessor, 0);
    std::printf("%s\n", p.name);
    std::printf("SM en la GPU:             %6d\n", p.multiProcessorCount);
    std::printf("hilos en un warp:         %6d\n", p.warpSize);
    std::printf("hilos en un bloque:       %6d\n", p.maxThreadsPerBlock);
    std::printf("hilos a la vez en un SM:  %6d\n", p.maxThreadsPerMultiProcessor);
    std::printf("bloques a la vez en un SM:%6d\n", bloques);
    std::printf("registros en un SM:       %6d\n", p.regsPerMultiprocessor);
}
