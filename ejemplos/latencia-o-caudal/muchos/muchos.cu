#include <algorithm>
#include <chrono>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>
#include <cuda_runtime.h>

// region: sigue
__global__ void sigue(const unsigned* donde, const unsigned* empieza, unsigned pasos, unsigned* final) {
    unsigned yo = blockIdx.x * blockDim.x + threadIdx.x;
    unsigned i = empieza[yo];  // cada hilo empieza en otro sitio de la cadena
    for (unsigned k = 0; k < pasos; k++) i = donde[i];
    final[yo] = i;
}
// endregion

int main() {
    constexpr size_t bytes = 256 << 20, salto = 32;
    constexpr unsigned casillas = bytes / 4 / salto, pasos = 20'000, maximo = 55'296;
    std::vector<unsigned> orden(casillas), donde(bytes / 4);
    std::iota(orden.begin(), orden.end(), 0u);
    std::shuffle(orden.begin(), orden.end(), std::mt19937{7});
    for (size_t k = 0; k < casillas; k++) donde[orden[k] * salto] = orden[(k + 1) % casillas] * salto;
    unsigned *alli, *empieza, *final;
    cudaMalloc(&alli, bytes);
    cudaMalloc(&empieza, maximo * 4);
    cudaMalloc(&final, maximo * 4);
    cudaMemcpy(alli, donde.data(), bytes, cudaMemcpyHostToDevice);

    // Reparte los hilos por la cadena. Cada vez empiezan donde nadie acaba de pasar, para no leer de la caché.
    auto reparte = [&, sitios = std::vector<unsigned>(maximo)](unsigned hilos, unsigned vez) mutable {
        for (unsigned h = 0; h < hilos; h++)
            sitios[h] = orden[(size_t{h} * (casillas / hilos) + size_t{vez} * pasos) % casillas] * salto;
        cudaMemcpy(empieza, sitios.data(), hilos * 4, cudaMemcpyHostToDevice);
    };

    // La GPU baja el reloj cuando no hace nada. Se la tiene un segundo trabajando antes de medir.
    using reloj = std::chrono::steady_clock;
    for (auto cuando = reloj::now(); reloj::now() - cuando < std::chrono::seconds{1}; cudaDeviceSynchronize()) {
        reparte(9216, 50);
        sigue<<<36, 256>>>(alli, empieza, pasos, final);
    }

    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    std::printf("%6s %12s %22s\n", "hilos", "cada lectura", "lecturas por segundo");
    struct { int bloques, hilos; } casos[] = {{1, 1}, {1, 32}, {36, 32}, {36, 256}, {216, 256}};
    for (auto [bloques, hilos] : casos) {
        std::vector<float> tardan(25);
        for (unsigned vez = 0; vez < tardan.size(); vez++) {
            reparte(bloques * hilos, vez);
            cudaEventRecord(antes);
            sigue<<<bloques, hilos>>>(alli, empieza, pasos, final);
            cudaEventRecord(despues);
            cudaEventSynchronize(despues);
            cudaEventElapsedTime(&tardan[vez], antes, despues);
        }
        std::ranges::sort(tardan);
        float ms = tardan[tardan.size() / 2];  // la de en medio
        double total = double(bloques) * hilos * pasos;
        std::printf("%6d %9.0f ns %15.0f millones\n", bloques * hilos, ms * 1e6 / pasos, total / ms / 1e3);
    }
}
