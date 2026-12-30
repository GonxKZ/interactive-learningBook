#include <algorithm>
#include <chrono>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>
#include <cuda_runtime.h>

// region: sigue
__global__ void sigue(const unsigned* donde, unsigned pasos, unsigned* final, unsigned long long* ns) {
    unsigned i = *final;  // sigue por donde lo dejó la vez anterior
    for (unsigned k = 0; k < 2000; k++) i = donde[i];  // para calentar
    unsigned long long antes, despues;
    asm volatile("mov.u64 %0, %%globaltimer;" : "=l"(antes));
    for (unsigned k = 0; k < pasos; k++) i = donde[i];
    *final = i;
    asm volatile("mov.u64 %0, %%globaltimer;" : "=l"(despues));
    *ns = despues - antes;
}
// endregion

// Una casilla de cada 128 bytes, en un orden al azar que pasa por todas.
std::vector<unsigned> revuelve(size_t bytes) {
    constexpr size_t salto = 32;
    std::vector<unsigned> orden(bytes / 4 / salto), donde(bytes / 4);
    std::iota(orden.begin(), orden.end(), 0u);
    std::shuffle(orden.begin(), orden.end(), std::mt19937{7});
    for (size_t k = 0; k < orden.size(); k++)
        donde[orden[k] * salto] = orden[(k + 1) % orden.size()] * salto;
    return donde;
}

int main() {
    unsigned* final;
    unsigned long long* ns;
    cudaMalloc(&final, sizeof *final);
    cudaMalloc(&ns, sizeof *ns);
    for (size_t kib : {16, 1024, 262144}) {
        std::vector<unsigned> donde = revuelve(kib * 1024);
        unsigned* alli;
        cudaMalloc(&alli, kib * 1024);
        cudaMemcpy(alli, donde.data(), kib * 1024, cudaMemcpyHostToDevice);
        constexpr unsigned pasos = 200'000;
        cudaMemset(final, 0, sizeof *final);
        // La GPU baja el reloj cuando no hace nada. Se la tiene un segundo trabajando antes de medir.
        using reloj = std::chrono::steady_clock;
        for (auto cuando = reloj::now(); reloj::now() - cuando < std::chrono::seconds{1}; cudaDeviceSynchronize())
            sigue<<<1, 1>>>(alli, pasos, final, ns);
        unsigned long long mejor = ~0ull;
        for (int vez = 0; vez < 10; vez++) {
            sigue<<<1, 1>>>(alli, pasos, final, ns);
            unsigned long long este;
            cudaMemcpy(&este, ns, sizeof este, cudaMemcpyDeviceToHost);
            mejor = std::min(mejor, este);
        }
        std::printf("%6zu KiB  %4.0f ns\n", kib, double(mejor) / pasos);
        cudaFree(alli);
    }
}
