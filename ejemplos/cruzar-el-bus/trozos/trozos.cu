#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <vector>

double micros(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    const int CUANTOS = 1024, CADA = 4096;
    std::vector<std::vector<char>> trozos(CUANTOS, std::vector<char>(CADA, 1));
    char *junto, *gpu;
    cudaMallocHost(&junto, CUANTOS * CADA);
    cudaMalloc(&gpu, CUANTOS * CADA);
    std::memset(junto, 0, CUANTOS * CADA);
    double sueltos = 1e9, juntos = 1e9;
    for (int vez = 0; vez < 300; ++vez) {
        sueltos = std::min(sueltos, micros([&] {
            // region: sueltos
            for (int t = 0; t < CUANTOS; ++t)
                cudaMemcpy(gpu + t * CADA, trozos[t].data(), CADA, cudaMemcpyHostToDevice);
            // endregion
        }));
        juntos = std::min(juntos, micros([&] {
            // region: juntos
            for (int t = 0; t < CUANTOS; ++t) std::memcpy(junto + t * CADA, trozos[t].data(), CADA);
            cudaMemcpy(gpu, junto, CUANTOS * CADA, cudaMemcpyHostToDevice);
            // endregion
        }));
    }
    std::printf("1024 copias de 4 KiB          %6.0f us\n", sueltos);
    std::printf("juntarlas y copiar 4 MiB      %6.0f us\n", juntos);
}
