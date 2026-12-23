#include <cstdio>

int main() {
    std::size_t bytes;
    cudaDeviceProp tarjeta;
    cudaDeviceGetLimit(&bytes, cudaLimitPrintfFifoSize);
    cudaGetDeviceProperties(&tarjeta, 0);
    std::printf("%zu bytes, %zu por cada SM\n", bytes, bytes / tarjeta.multiProcessorCount);
}
