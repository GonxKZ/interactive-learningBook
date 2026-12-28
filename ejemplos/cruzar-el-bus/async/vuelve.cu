#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

int main() {
    const size_t MIB = 1 << 20;
    char *corriente = static_cast<char *>(std::malloc(64 * MIB)), *fijada, *gpu;
    cudaMallocHost(&fijada, 64 * MIB);
    cudaMalloc(&gpu, 64 * MIB);
    std::memset(corriente, 1, 64 * MIB);
    std::memset(fijada, 1, 64 * MIB);

    // Lo que tarda en volver la llamada, en microsegundos, con la GPU ocupada en otra cosa.
    auto vuelve = [&](char *cpu, size_t bytes, bool sube) {
        double menor = 1e9;
        for (int vez = 0; vez < 8; ++vez) {
            cudaDeviceSynchronize();
            // region: medir
            ocupar<<<1, 1>>>(50'000'000);  // unos 20 ms
            auto antes = std::chrono::steady_clock::now();
            if (sube) cudaMemcpyAsync(gpu, cpu, bytes, cudaMemcpyHostToDevice, 0);
            else cudaMemcpyAsync(cpu, gpu, bytes, cudaMemcpyDeviceToHost, 0);
            std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
            // endregion
            menor = std::min(menor, t.count());
        }
        return menor;
    };
    vuelve(corriente, 4096, true);
    std::printf("%10s %12s %12s %12s %12s\n", "", "subir,", "subir,", "bajar,", "bajar,");
    std::printf("%10s %12s %12s %12s %12s\n", "KiB", "malloc", "fijada", "malloc", "fijada");
    for (size_t bytes : {size_t(4096), MIB, 2 * MIB, 4 * MIB, 64 * MIB})
        std::printf("%10zu %12.0f %12.0f %12.0f %12.0f\n", bytes / 1024, vuelve(corriente, bytes, true),
                    vuelve(fijada, bytes, true), vuelve(corriente, bytes, false), vuelve(fijada, bytes, false));
}
