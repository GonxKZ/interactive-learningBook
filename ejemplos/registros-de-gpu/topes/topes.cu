#include <algorithm>
#include <chrono>
#include <cstdio>
#include "mezclar.cu"

using Kernel = void (*)(const float *, float *);

int main() {
    const Kernel kernels[] = {mezclar<1>, mezclar<2>, mezclar<3>,
                              mezclar<4>, mezclar<5>, mezclar<6>};
    float *x, *y;
    cudaMalloc(&x, N * sizeof(float));
    cudaMalloc(&y, N * sizeof(float));
    cudaMemset(x, 0, N * sizeof(float));
    double mejor[6];
    std::fill_n(mejor, 6, 1e9);
    // Se mide cada uno una vez y se vuelve a empezar, para que un cambio
    // del reloj de la GPU no le toque siempre al mismo.
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 6; ++c) {
            auto antes = std::chrono::steady_clock::now();
            kernels[c]<<<N / 256, 256>>>(x, y);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms =
                std::chrono::steady_clock::now() - antes;
            mejor[c] = std::min(mejor[c], ms.count());
        }

    std::printf("bloques  registros  bytes en       bloques\n");
    std::printf("pedidos  por hilo   memoria local  que caben     ms\n");
    for (int c = 0; c < 6; ++c) {
        cudaFuncAttributes a;
        cudaFuncGetAttributes(&a, kernels[c]);
        int caben;
        cudaOccupancyMaxActiveBlocksPerMultiprocessor(
            &caben, kernels[c], 256, 0);
        std::printf("%4d %10d %12zu %13d %9.2f\n", c + 1, a.numRegs,
                    a.localSizeBytes, caben, mejor[c]);
    }
    cudaFree(x);
    cudaFree(y);
}
