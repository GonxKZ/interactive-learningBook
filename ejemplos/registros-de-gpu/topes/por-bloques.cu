#include <algorithm>
#include <chrono>
#include <cstdio>
#include "mezclar.cu"

int main() {
    void (*const kernels[])(const float *, float *) = {mezclar<3>, mezclar<6>};
    float *x, *y;
    cudaMalloc(&x, N * sizeof(float));
    cudaMalloc(&y, N * sizeof(float));
    cudaMemset(x, 0, N * sizeof(float));
    double mejor[2][7];
    std::fill_n(mejor[0], 14, 1e9);
    for (int vez = 0; vez < 40; ++vez)
        for (int bloques = 1; bloques <= 6; ++bloques)
            for (int c = 0; c < 2; ++c) {
                auto antes = std::chrono::steady_clock::now();
                kernels[c]<<<36 * bloques, 256>>>(x, y);
                cudaDeviceSynchronize();
                std::chrono::duration<double, std::milli> ms =
                    std::chrono::steady_clock::now() - antes;
                mejor[c][bloques] = std::min(mejor[c][bloques], ms.count());
            }
    cudaFuncAttributes a;
    cudaFuncGetAttributes(&a, kernels[1]);
    std::printf("bloques en  KiB de pila  ms sin     ms con     ms que suma\n");
    std::printf("cada SM     en cada SM   derrames   derrames   el ultimo bloque\n");
    for (int b = 1; b <= 6; ++b)
        std::printf("%6d %12zu %11.2f %10.2f %12.2f\n", b,
                    a.localSizeBytes * 256 * b / 1024, mejor[0][b], mejor[1][b],
                    mejor[1][b] - (b > 1 ? mejor[1][b - 1] : 0));
    cudaFree(x);
    cudaFree(y);
}
