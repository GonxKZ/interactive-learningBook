#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

const size_t KIB = 1024, TODO = 64 * KIB * KIB;
char *cpu, *gpu;

// region: bucle
// Pide copias seguidas con la GPU ocupada. Devuelve cuál es la primera que no vuelve enseguida.
int primera_que_espera(size_t bytes) {
    ocupar<<<1, 1>>>(50'000'000);  // unos 20 ms
    for (size_t van = 0; (van + 1) * bytes <= TODO; ++van) {
        auto antes = std::chrono::steady_clock::now();
        cudaMemcpyAsync(gpu + van * bytes, cpu + van * bytes, bytes, cudaMemcpyHostToDevice, 0);
        std::chrono::duration<double, std::milli> t = std::chrono::steady_clock::now() - antes;
        if (t.count() > 5) return van + 1;
    }
    return 0;
}
// endregion

int main() {
    cpu = static_cast<char *>(std::malloc(TODO));
    std::memset(cpu, 1, TODO);
    cudaMalloc(&gpu, TODO);
    primera_que_espera(4 * KIB);  // la primera vez se prepara todo
    std::printf("%12s %18s\n", "cada una", "espera la número");
    for (size_t kib : {16, 64, 65, 256, 1024, 2048, 4096}) {
        int tarde = 0;  // de cinco veces, la que más ha aguantado
        for (int vez = 0; vez < 5; ++vez) {
            cudaDeviceSynchronize();
            tarde = std::max(tarde, primera_que_espera(kib * KIB));
        }
        std::printf("%8zu KiB %17d\n", kib, tarde);
    }
}
