#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <numeric>

double milis(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    const size_t N = 16 << 20, BYTES = N * sizeof(int);
    int *normal, *combinada, *gpu;
    // region: pedir
    cudaHostAlloc(&normal, BYTES, cudaHostAllocDefault);
    cudaHostAlloc(&combinada, BYTES, cudaHostAllocWriteCombined);
    // endregion
    cudaMalloc(&gpu, BYTES);
    long long suma = 0;
    std::printf("%-24s %12s %14s\n", "64 MiB, en ms", "fijada", "y combinada");
    auto fila = [&](const char *nombre, int veces, auto &&hacer) {
        double menor[2] = {1e9, 1e9};
        for (int vez = 0; vez < veces; ++vez) {
            menor[0] = std::min(menor[0], milis([&] { hacer(normal); }));
            menor[1] = std::min(menor[1], milis([&] { hacer(combinada); }));
        }
        std::printf("%-24s %12.1f %14.1f\n", nombre, menor[0], menor[1]);
    };
    fila("la CPU los escribe", 60, [&](int *x) { std::memset(x, 1, BYTES); });
    fila("la GPU se los lleva", 60, [&](int *x) { cudaMemcpy(gpu, x, BYTES, cudaMemcpyHostToDevice); });
    fila("la CPU los lee", 6, [&](int *x) { suma += std::accumulate(x, x + N, 0LL); });
    if (suma == 0) std::puts("la suma no puede ser cero");
}
