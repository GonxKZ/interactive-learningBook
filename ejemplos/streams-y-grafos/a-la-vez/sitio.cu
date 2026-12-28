#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>

// region: kernel
__global__ void ocupar(long long ciclos) {
    extern __shared__ char compartida[];
    compartida[threadIdx.x] = 1;
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}
// endregion

int main(int argumentos, char **argumento) {
    const size_t KIB = std::atoi(argumento[1]);
    cudaStream_t uno, otro;
    cudaStreamCreateWithFlags(&uno, cudaStreamNonBlocking);
    cudaStreamCreateWithFlags(&otro, cudaStreamNonBlocking);
    for (int k = 0; k < 100; ++k) ocupar<<<1, 1, 1024>>>(20'000'000);  // que la GPU suba de reloj
    cudaDeviceProp ficha;
    cudaGetDeviceProperties(&ficha, 0);
    std::printf("SM: %d, y cada bloque pide %zu KiB\n", ficha.multiProcessorCount, KIB);
    std::printf("%22s %26s\n", "bloques del primero", "el segundo acaba a los");
    for (int a = 2; a < argumentos; ++a) {
        const int bloques = std::atoi(argumento[a]);
        double menor = 1e9;
        for (int vez = 0; vez < 5; ++vez) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            // region: lanzar
            ocupar<<<bloques, 1, KIB * 1024, uno>>>(40'000'000);
            ocupar<<<1, 1, KIB * 1024, otro>>>(4'000'000);
            cudaStreamSynchronize(otro);
            // endregion
            std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
            menor = std::min(menor, t.count());
        }
        std::printf("%22d %23.1f ms\n", bloques, menor);
    }
}
