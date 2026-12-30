#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

double micros(auto &&hacer) {
    auto antes = std::chrono::steady_clock::now();
    hacer();
    std::chrono::duration<double, std::micro> t = std::chrono::steady_clock::now() - antes;
    return t.count();
}

int main() {
    const size_t MIB = 1 << 20, tamanos[] = {4, 4096, 65536, MIB, 16 * MIB, 256 * MIB};
    // region: las-dos
    char *corriente = static_cast<char *>(std::malloc(256 * MIB)), *fijada, *gpu;
    cudaMallocHost(&fijada, 256 * MIB);
    cudaMalloc(&gpu, 256 * MIB);
    // endregion
    std::memset(corriente, 1, 256 * MIB);
    std::memset(fijada, 1, 256 * MIB);
    for (int sentido = 0; sentido < 2; ++sentido) {
        std::printf(sentido ? "\nde la GPU a la CPU\n" : "de la CPU a la GPU\n");
        std::printf("%10s %18s %18s\n", "", "malloc", "cudaMallocHost");
        std::printf("%10s %10s %7s %10s %7s\n", "bytes", "us", "GB/s", "us", "GB/s");
        for (size_t bytes : tamanos) {
            double menor[2] = {1e9, 1e9};
            for (int vez = 0; vez < (bytes < MIB ? 2000 : 40); ++vez)
                for (int k = 0; k < 2; ++k) {
                    char *cpu = k ? fijada : corriente;
                    menor[k] = std::min(menor[k], micros([&] {
                        if (sentido) cudaMemcpy(cpu, gpu, bytes, cudaMemcpyDeviceToHost);
                        else cudaMemcpy(gpu, cpu, bytes, cudaMemcpyHostToDevice);
                        cudaDeviceSynchronize();  // subiendo, cudaMemcpy puede volver antes de que llegue el final
                    }));
                }
            std::printf("%10zu %10.1f %7.2f %10.1f %7.2f\n", bytes, menor[0], bytes / menor[0] / 1e3, menor[1],
                        bytes / menor[1] / 1e3);
        }
    }
}
