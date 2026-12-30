#include <algorithm>
#include <chrono>
#include <cstdio>

const int HILOS = 256;
const unsigned SECTORES = 1u << 23;  // 256 MiB, y cada carril lee un sector

// region: sueltos
// Se leen siempre los mismos sectores, todos y una vez. Van en grupos que están juntos, y los grupos, barajados.
__global__ void sueltos(const float *x, float *y, unsigned juntos) {
    unsigned i = blockIdx.x * HILOS + threadIdx.x;
    unsigned grupos = SECTORES / juntos;
    unsigned grupo = i / juntos * 1540483477u % grupos;
    float suma = x[(grupo * juntos + i % juntos) * 8];
    if (suma == 1.5f) y[0] = suma;
}
// endregion

int main() {
    const unsigned juntos[] = {1, 2, 4, 8, 32, 128};
    float *x, *y;
    cudaMalloc(&x, SECTORES * 32ull);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, SECTORES * 32ull);
    double menor[6];
    std::fill_n(menor, 6, 1e9);
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 6; ++c) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            sueltos<<<SECTORES / HILOS, HILOS>>>(x, y, juntos[c]);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
            menor[c] = std::min(menor[c], ms.count());
        }
    std::printf("bytes    sectores       ms     GB/s\n");
    std::printf("juntos   por warp\n");
    for (int c = 0; c < 6; ++c)
        std::printf("%6u %10d %8.2f %8.0f\n", juntos[c] * 32, 32, menor[c], SECTORES * 32.0 / menor[c] / 1e6);
    cudaFree(x);
    cudaFree(y);
}
