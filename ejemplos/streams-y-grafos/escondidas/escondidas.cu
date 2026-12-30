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
    // un kernel de unos 100 ms en un stream de cada clase.
    auto nada_antes = [] {};
    auto probar = [&](const char *nombre, auto &&llamada, auto &&preparar) {
        std::printf("%-36s", nombre);
        for (int caso = 0; caso < 3; ++caso) {
            double menor = 1e9;
            for (int vez = 0; vez < 10; ++vez) {
                cudaDeviceSynchronize();
                preparar();
                if (caso > 0) ocupar<<<1, 1, 0, caso == 1 ? apartado : normal>>>(250'000'000);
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
    probar("un kernel en otro stream", [&] { nada<<<1, 1, 0, libre>>>(); }, nada_antes);
    probar("un kernel sin decir stream", [&] { nada<<<1, 1>>>(); }, nada_antes);
    probar("cudaMemcpyAsync, fijada", [&] { cudaMemcpyAsync(gpu, fijada, BYTES, cudaMemcpyHostToDevice, libre); }, nada_antes);
    probar("cudaMemcpyAsync, malloc", [&] { cudaMemcpyAsync(gpu, corriente, BYTES, cudaMemcpyHostToDevice, libre); }, nada_antes);
    probar("cudaMemcpy, fijada", [&] { cudaMemcpy(gpu, fijada, BYTES, cudaMemcpyHostToDevice); }, nada_antes);
    probar("cudaMemset", [&] { cudaMemset(gpu, 0, BYTES); }, nada_antes);
    probar("cudaMalloc", [&] { cudaMalloc(&otra, BYTES); }, nada_antes);
    probar("cudaFree", [&] { cudaFree(otra); }, [&] { cudaMalloc(&otra, BYTES); });
    probar("cudaMallocAsync y cudaFreeAsync", [&] { cudaMallocAsync(&otra, BYTES, libre), cudaFreeAsync(otra, libre); }, nada_antes);
    probar("cudaMallocHost", [&] { cudaMallocHost(&otra, BYTES); }, nada_antes);
    probar("cudaFreeHost", [&] { cudaFreeHost(otra); }, [&] { cudaMallocHost(&otra, BYTES); });
    probar("cudaStreamCreate", [&] { cudaStream_t s; cudaStreamCreate(&s); }, nada_antes);
}
