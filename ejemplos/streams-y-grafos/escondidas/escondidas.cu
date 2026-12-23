#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}
__global__ void nada() {}

int main() {
    const size_t BYTES = 16 << 20;
    cudaStream_t libre;
    cudaStreamCreateWithFlags(&libre, cudaStreamNonBlocking);
    char *corriente = static_cast<char *>(std::malloc(BYTES)), *fijada, *gpu, *otra;
    cudaMallocHost(&fijada, BYTES);
    cudaMalloc(&gpu, BYTES);
    std::memset(corriente, 1, BYTES);
    std::memset(fijada, 1, BYTES);
    for (int k = 0; k < 100; ++k) ocupar<<<1, 1, 0, libre>>>(20'000'000);

    // region: probar
    cudaStream_t apartado, normal;
    cudaStreamCreateWithFlags(&apartado, cudaStreamNonBlocking);
    cudaStreamCreate(&normal);
    // Lo que tarda en volver una llamada con la GPU sin nada que hacer, y con
    // un kernel de unos 20 ms en un stream de cada clase.
    auto probar = [&](const char *nombre, auto &&llamada) {
        std::printf("%-36s", nombre);
        for (int caso = 0; caso < 3; ++caso) {
            double menor = 1e9;
            for (int vez = 0; vez < 10; ++vez) {
                cudaDeviceSynchronize();
                if (caso > 0) ocupar<<<1, 1, 0, caso == 1 ? apartado : normal>>>(50'000'000);
                auto antes = std::chrono::steady_clock::now();
                llamada();
                std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
                menor = std::min(menor, t.count());
            }
            std::printf(" %11.2f ms", menor);
        }
        std::printf("\n");
    };
    // endregion
    std::printf("%36s %14s %14s %14s\n", "", "GPU libre", "NonBlocking", "normal");
    probar("un kernel en otro stream", [&] { nada<<<1, 1, 0, libre>>>(); });
    probar("un kernel sin decir stream", [&] { nada<<<1, 1>>>(); });
    probar("cudaMemcpyAsync, fijada", [&] { cudaMemcpyAsync(gpu, fijada, BYTES, cudaMemcpyHostToDevice, libre); });
    probar("cudaMemcpyAsync, malloc", [&] { cudaMemcpyAsync(gpu, corriente, BYTES, cudaMemcpyHostToDevice, libre); });
    probar("cudaMemcpy, fijada", [&] { cudaMemcpy(gpu, fijada, BYTES, cudaMemcpyHostToDevice); });
    probar("cudaMemset", [&] { cudaMemset(gpu, 0, BYTES); });
    probar("cudaMalloc", [&] { cudaMalloc(&otra, BYTES); });
    probar("cudaMalloc y cudaFree", [&] { cudaMalloc(&otra, BYTES), cudaFree(otra); });
    probar("cudaMallocAsync y cudaFreeAsync", [&] { cudaMallocAsync(&otra, BYTES, libre), cudaFreeAsync(otra, libre); });
    probar("cudaMallocHost y cudaFreeHost", [&] { cudaMallocHost(&otra, BYTES), cudaFreeHost(otra); });
    probar("cudaStreamCreate", [&] { cudaStream_t s; cudaStreamCreate(&s); });
}
