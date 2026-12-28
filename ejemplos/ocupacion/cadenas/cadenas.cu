#include <algorithm>
#include <chrono>
#include <cstdio>

// region: kernel
template <int CADENAS>
__global__ void calcular(float *y, int vueltas, float a, float b) {
    float x[CADENAS];
    for (int c = 0; c < CADENAS; c++) x[c] = threadIdx.x + c;
    for (int i = 0; i < vueltas; i++)
#pragma unroll
        for (int j = 0; j < 64; j++)
#pragma unroll
            for (int c = 0; c < CADENAS; c++) x[c] = x[c] * a + b;
    for (int c = 1; c < CADENAS; c++) x[0] += x[c];
    if (x[0] == 1.5f) *y = x[0];
}
// endregion

const int SM = 36;
float *y;

template <int CADENAS>
double teraflops(int warps) {
    const int bloques = warps > 32 ? 2 : 1, hilos = 32 * warps / bloques;
    const int vueltas = 200000 / warps / CADENAS;
    double menor = 1e9;
    for (int vez = 0; vez < 12; vez++) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        calcular<CADENAS><<<SM * bloques, hilos>>>(y, vueltas, 0.999f, 0.001f);
        cudaDeviceSynchronize();
        std::chrono::duration<double> s = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, s.count());
    }
    return 2.0 * SM * 32 * warps * vueltas * 64 * CADENAS / menor / 1e12;
}

int main() {
    cudaMalloc(&y, sizeof(float));
    for (int vez = 0; vez < 60; vez++) teraflops<4>(32);
    std::printf("TFLOP/s                      cadenas en cada hilo\n");
    std::printf("warps en cada SM        1       2       4       8\n");
    for (int warps : {1, 2, 4, 8, 12, 16, 24, 32, 48})
        std::printf("%8d %16.1f %7.1f %7.1f %7.1f\n", warps, teraflops<1>(warps),
                    teraflops<2>(warps), teraflops<4>(warps), teraflops<8>(warps));
}
