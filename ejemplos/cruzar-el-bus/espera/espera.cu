#include <algorithm>
#include <chrono>
#include <cstdio>
#include <numeric>
#include <random>
#include <vector>

// region: kernel
// Un solo hilo. Cada número dice dónde está el siguiente, así que no se puede pedir ninguno por adelantado.
__global__ void seguir(const unsigned *memoria, int pasos, unsigned *donde) {
    unsigned aqui = *donde;
    for (int paso = 0; paso < pasos; ++paso) aqui = memoria[aqui];
    *donde = aqui;
}
// endregion

int main() {
    // 256 MiB con un número en cada 256 bytes. No se pasa dos veces por el mismo, y nada está ya en una caché.
    const size_t SALTO = 64, CUANTOS = 1 << 20, BYTES = SALTO * CUANTOS * sizeof(unsigned);
    const int PASOS = 16384;
    unsigned *cpu, *gpu, *donde;
    cudaMallocHost(&cpu, BYTES);
    cudaMallocHost(&donde, sizeof(unsigned));
    cudaMalloc(&gpu, BYTES);
    std::vector<unsigned> orden(CUANTOS);
    std::iota(orden.begin(), orden.end(), 0u);
    std::shuffle(orden.begin() + 1, orden.end(), std::mt19937(1));
    for (size_t i = 0; i < CUANTOS; ++i) cpu[orden[i] * SALTO] = orden[(i + 1) % CUANTOS] * SALTO;
    cudaMemcpy(gpu, cpu, BYTES, cudaMemcpyHostToDevice);
    for (const unsigned *memoria : {gpu, cpu}) {
        double menor = 1e9;
        *donde = 0;
        for (int vez = 0; vez < 60; ++vez) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            seguir<<<1, 1>>>(memoria, PASOS, donde);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::nano> t = std::chrono::steady_clock::now() - antes;
            menor = std::min(menor, t.count() / PASOS);
        }
        std::printf(memoria == gpu ? "en la memoria de la GPU" : "en la RAM, por el bus  ");
        std::printf("   %5.0f ns cada lectura\n", menor);
    }
}
