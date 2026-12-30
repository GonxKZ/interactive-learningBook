#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>

const unsigned SALTO = 64, CUANTOS = 1 << 20;  // un número en cada 256 bytes, y 256 MiB en total

// region: kernel
// Un solo hilo deja un número en cada sitio, saltando de un lado a otro de la memoria.
__global__ void dejar(unsigned *memoria, unsigned pasos) {
    for (unsigned paso = 0; paso < pasos; ++paso) memoria[paso * 40503 % CUANTOS * SALTO] = paso;
}
// endregion

int main() {
    const size_t BYTES = size_t(SALTO) * CUANTOS * sizeof(unsigned);
    const unsigned PASOS = 16384;
    unsigned *cpu, *gpu;
    cudaMallocHost(&cpu, BYTES);
    cudaMalloc(&gpu, BYTES);
    std::memset(cpu, 0, BYTES);
    for (unsigned *memoria : {gpu, cpu}) {
        double menor = 1e9;
        for (int vez = 0; vez < 60; ++vez) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            dejar<<<1, 1>>>(memoria, PASOS);
            cudaDeviceSynchronize();  // hasta que todo está escrito
            std::chrono::duration<double, std::nano> t = std::chrono::steady_clock::now() - antes;
            menor = std::min(menor, t.count() / PASOS);
        }
        std::printf(memoria == gpu ? "en la memoria de la GPU" : "en la RAM, por el bus  ");
        std::printf("   %5.0f ns cada escritura\n", menor);
    }
}
