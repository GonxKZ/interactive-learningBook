#include <algorithm>
#include <chrono>
#include <cstdio>

const int SM = 36, VUELTAS = 2000, KIB = 256;  // un KiB son 256 float

// region: kernel
__global__ void repasar(const float *x, float *y, int cuantos) {
    int t = threadIdx.x;
    float suma = 0;
    for (int v = 0; v < VUELTAS; ++v)
        for (int i = t; i < cuantos; i += blockDim.x) suma += x[blockIdx.x * cuantos + i];
    y[blockIdx.x * blockDim.x + t] = suma;
}
// endregion

int main() {
    const int leidos[] = {16, 48, 80, 112}, pedidos[] = {0, 7, 15, 31, 63, 96};
    float *x, *y;
    cudaMalloc(&x, SM * 128 * 1024);
    cudaMalloc(&y, SM * 1024 * sizeof(float));
    cudaMemset(x, 0, SM * 128 * 1024);
    cudaFuncSetAttribute(repasar, cudaFuncAttributeMaxDynamicSharedMemorySize, 96 * 1024);

    auto tabla = [&](int hilos) {
        double menor[4][6];
        std::fill_n(menor[0], 24, 1e9);
        for (int vez = 0; vez < 15; ++vez)
            for (int i = 0; i < 4; ++i)
                for (int j = 0; j < 6; ++j) {
                    cudaDeviceSynchronize();
                    auto antes = std::chrono::steady_clock::now();
                    repasar<<<SM, hilos, std::size_t(pedidos[j]) * 1024>>>(x, y, leidos[i] * KIB);
                    cudaDeviceSynchronize();
                    std::chrono::duration<double, std::nano> ns = std::chrono::steady_clock::now() - antes;
                    menor[i][j] = std::min(menor[i][j], ns.count() / VUELTAS / leidos[i]);
                }
        for (int i = 0; i < 4; ++i) {
            std::printf("ns por KiB, leyendo %3d   ", leidos[i]);
            for (double ns : menor[i]) std::printf("%7.1f", ns);
            std::printf("\n");
        }
    };

    std::printf("KiB de compartida pedidos ");
    for (int kib : pedidos) std::printf("%7d", kib);
    std::printf("\n\nbloques de 1024 hilos, solo cabe uno\n");
    tabla(1024);
    std::printf("\nbloques de 256 hilos, caben hasta seis\n");
    tabla(256);
    // region: preferir
    cudaFuncSetAttribute(repasar, cudaFuncAttributePreferredSharedMemoryCarveout, cudaSharedmemCarveoutMaxL1);
    // endregion
    std::printf("\nlos de 256, prefiriendo la L1\n");
    tabla(256);
    cudaFree(x);
    cudaFree(y);
}
