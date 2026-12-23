#include <chrono>
#include <cstdio>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}
__global__ void nada() {}

int main() {
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    for (int k = 0; k < 50; ++k) ocupar<<<1, 1, 0, cola>>>(20'000'000);
    nada<<<1, 1, 0, cola>>>();
    for (int vez = 0; vez < 3; ++vez) {
        cudaStreamSynchronize(cola);
        // region: llenar
        ocupar<<<1, 1, 0, cola>>>(250'000'000);  // unos 100 ms
        for (int k = 1; k <= 10'000; ++k) {
            auto antes = std::chrono::steady_clock::now();
            nada<<<1, 1, 0, cola>>>();
            std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
            if (t.count() > 10) {
                std::printf("el lanzamiento %d tarda %.0f ms en volver\n", k, t.count());
                break;
            }
        }
        // endregion
    }
}
