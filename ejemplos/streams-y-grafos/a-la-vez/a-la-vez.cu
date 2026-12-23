#include <algorithm>
#include <chrono>
#include <cstdio>

// region: kernel
__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}
// endregion

int main() {
    cudaStream_t colas[32];
    for (auto &cola : colas) cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    for (int k = 0; k < 100; ++k) ocupar<<<1, 1>>>(20'000'000);  // que la GPU suba de reloj
    std::printf("%8s %18s %18s\n", "kernels", "en un stream", "uno en cada uno");
    for (int kernels : {1, 2, 4, 8, 9, 16, 32}) {
        double milis[2] = {1e9, 1e9};
        for (int vez = 0; vez < 5; ++vez)
            for (int repartidos : {0, 1}) {
                cudaDeviceSynchronize();
                auto antes = std::chrono::steady_clock::now();
                // region: lanzar
                for (int k = 0; k < kernels; ++k) ocupar<<<1, 1, 0, colas[repartidos ? k : 0]>>>(20'000'000);
                // endregion
                cudaDeviceSynchronize();
                std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
                milis[repartidos] = std::min(milis[repartidos], t.count());
            }
        std::printf("%8d %15.1f ms %15.1f ms\n", kernels, milis[0], milis[1]);
    }
}
