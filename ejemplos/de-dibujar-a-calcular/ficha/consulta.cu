#include <cstdio>

int main() {
    // region: pregunta
    cudaDeviceProp ficha;
    cudaGetDeviceProperties(&ficha, 0);
    printf("%s\n", ficha.name);
    printf("capacidad de cómputo  %d.%d\n", ficha.major, ficha.minor);
    printf("SM                    %d\n", ficha.multiProcessorCount);
    printf("caché L2              %d MiB\n", ficha.l2CacheSize >> 20);
    printf("memoria               %.1f GiB\n", ficha.totalGlobalMem / double(1 << 30));
    printf("cables hasta ella     %d\n", ficha.memoryBusWidth);
    printf("integrada             %s\n", ficha.integrated ? "sí" : "no");
    // endregion
}
