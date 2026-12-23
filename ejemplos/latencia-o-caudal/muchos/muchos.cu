#include <algorithm>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>
#include <cuda_runtime.h>

// region: sigue
__global__ void sigue(const unsigned* donde, unsigned casillas, unsigned pasos, unsigned vez, unsigned* final) {
    unsigned yo = blockIdx.x * blockDim.x + threadIdx.x;
    unsigned i = (yo + vez * 55'296) * 2654435761u % casillas * 32;  // cada hilo empieza en otro sitio
    for (unsigned k = 0; k < pasos; k++) i = donde[i];
    final[yo] = i;
}
// endregion

int main() {
    constexpr size_t bytes = 256 << 20, salto = 32;
    constexpr unsigned casillas = bytes / 4 / salto;
    std::vector<unsigned> orden(casillas), donde(bytes / 4);
    std::iota(orden.begin(), orden.end(), 0u);
    std::shuffle(orden.begin(), orden.end(), std::mt19937{7});
    for (size_t k = 0; k < casillas; k++) donde[orden[k] * salto] = orden[(k + 1) % casillas] * salto;
    unsigned *alli, *final;
    cudaMalloc(&alli, bytes);
    cudaMalloc(&final, 55'296 * 4);
    cudaMemcpy(alli, donde.data(), bytes, cudaMemcpyHostToDevice);
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::printf("%6s %12s %22s\n", "hilos", "cada lectura", "lecturas por segundo");
    struct { int bloques, hilos; } casos[] = {{1, 1}, {1, 32}, {36, 32}, {36, 256}, {216, 256}};
    for (auto [bloques, hilos] : casos) {
        constexpr unsigned pasos = 20'000;
        float mejor = 1e30f;
        for (int vez = 0; vez < 5; vez++) {
            cudaEventRecord(antes);
            sigue<<<bloques, hilos>>>(alli, casillas, pasos, vez, final);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            float ms;
            cudaEventElapsedTime(&ms, antes, despues);
            mejor = std::min(mejor, ms);
        }
        double total = double(bloques) * hilos * pasos;
        std::printf("%6d %9.0f ns %15.0f millones\n", bloques * hilos, mejor * 1e6 / pasos, total / mejor / 1e3);
    }
}
