#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

double milis(auto &&hacer) {
    cudaDeviceSynchronize();
    auto antes = std::chrono::steady_clock::now();
    hacer();
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    const size_t BYTES = 128 << 20;
    char *cpu_a, *cpu_b, *gpu_a, *gpu_b;
    cudaMallocHost(&cpu_a, BYTES);
    cudaMallocHost(&cpu_b, BYTES);
    cudaMalloc(&gpu_a, BYTES);
    cudaMalloc(&gpu_b, BYTES);
    std::memset(cpu_a, 1, BYTES);
    std::memset(cpu_b, 1, BYTES);
    cudaDeviceProp ficha;
    cudaGetDeviceProperties(&ficha, 0);
    std::printf("motores de copia: %d\n\n", ficha.asyncEngineCount);

    // region: streams
    cudaStream_t uno, otro, tercero;
    cudaStreamCreate(&uno);
    cudaStreamCreate(&otro);
    cudaStreamCreate(&tercero);
    auto subir = [&](char *a, char *de, cudaStream_t por) { cudaMemcpyAsync(a, de, BYTES, cudaMemcpyHostToDevice, por); };
    auto bajar = [&](char *a, char *de, cudaStream_t por) { cudaMemcpyAsync(a, de, BYTES, cudaMemcpyDeviceToHost, por); };
    auto calcular = [&](cudaStream_t por) { ocupar<<<1, 1, 0, por>>>(20'000'000); };
    // endregion
    const char *nombres[] = {"subir 128 MiB", "bajar 128 MiB", "un kernel", "dos subidas a la vez", "subir y bajar a la vez",
                             "las tres cosas a la vez"};
    double menor[6];
    std::fill_n(menor, 6, 1e9);
    for (int vez = 0; vez < 40; ++vez) {
        const double estos[] = {
            milis([&] { subir(gpu_a, cpu_a, uno); }),
            milis([&] { bajar(cpu_b, gpu_b, uno); }),
            milis([&] { calcular(uno); }),
            milis([&] { subir(gpu_a, cpu_a, uno), subir(gpu_b, cpu_b, otro); }),
            milis([&] { subir(gpu_a, cpu_a, uno), bajar(cpu_b, gpu_b, otro); }),
            milis([&] { subir(gpu_a, cpu_a, uno), bajar(cpu_b, gpu_b, otro), calcular(tercero); }),
        };
        for (int c = 0; c < 6; ++c) menor[c] = std::min(menor[c], estos[c]);
    }
    for (int c = 0; c < 6; ++c) std::printf("%-25s %6.1f ms\n", nombres[c], menor[c]);
}
