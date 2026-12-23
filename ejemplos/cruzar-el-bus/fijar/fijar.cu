#include <sys/mman.h>

#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>

double milis(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    void *algo;
    cudaMalloc(&algo, 4);  // para que CUDA ya esté en marcha
    std::printf("%6s %18s %18s %18s\n", "MiB", "pedir memoria", "fijar la que", "cudaMallocHost,");
    std::printf("%6s %18s %18s %18s\n", "", "y estrenarla, ms", "ya hay, ms", "ms");
    for (size_t mib : {1, 16, 256}) {
        const size_t bytes = mib << 20;
        double menor[3] = {1e9, 1e9, 1e9};
        for (int vez = 0; vez < 12; ++vez) {
            // region: fijar
            void *mia = mmap(nullptr, bytes, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0), *suya;
            menor[0] = std::min(menor[0], milis([&] { std::memset(mia, 1, bytes); }));
            menor[1] = std::min(menor[1], milis([&] { cudaHostRegister(mia, bytes, 0); }));
            menor[2] = std::min(menor[2], milis([&] { cudaMallocHost(&suya, bytes); }));
            // endregion
            cudaHostUnregister(mia);
            munmap(mia, bytes);
            cudaFreeHost(suya);
        }
        std::printf("%6zu %18.2f %18.2f %18.2f\n", mib, menor[0], menor[1], menor[2]);
    }
}
