#include <cublas_v2.h>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include "compartida.cu"
#include "kernel.cu"

// region: caben
template <class Kernel>
void cuanto_cabe(const char *nombre, Kernel kernel, int hilos) {
    cudaFuncAttributes gasta;
    int bloques;
    cudaFuncGetAttributes(&gasta, kernel);
    cudaOccupancyMaxActiveBlocksPerMultiprocessor(&bloques, kernel, hilos, 0);
    const double ocupacion = bloques * hilos / 32 / 48.0;
    std::printf("%-24s %6d %9zu KiB %6d %6d %8.0f %%\n", nombre,
                gasta.numRegs, gasta.sharedSizeBytes / 1024, hilos, bloques,
                100 * ocupacion);
}
// endregion

int main(int, char **argv) {
    std::printf("%-24s %6s %13s %6s %6s %10s\n", "", "regs", "compartida", "hilos", "caben", "ocupacion");
    cuanto_cabe("la tercera", compartida, 1024);
    cuanto_cabe("la septima", multiplicar<NADA>, 256);
    std::printf("\n");
    const int n = std::atoi(argv[1]);
    const size_t bytes = size_t(n) * n * sizeof(float);
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) {
        cudaMalloc(p, bytes);
        cudaMemset(*p, 0, bytes);
    }
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;
    const dim3 bloques(n / LADO, n / LADO);
    struct { const char *nombre; std::function<void()> lanzar; double ms = 1e9; } casos[] = {
        {"cuBLAS", [&] { cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, n, n, n, &uno, B, n, A, n, &cero, C, n); }},
        {"la tercera", [&] { compartida<<<dim3(n / 32, n / 32), dim3(32, 32)>>>(n, A, B, C); }},
        {"la septima, entera", [&] { multiplicar<NADA><<<bloques, 256>>>(n, A, B, C); }},
        {"sin leer la global", [&] { multiplicar<GLOBAL><<<bloques, 256>>>(n, A, B, C); }},
        {"sin leer la compartida", [&] { multiplicar<COMPARTIDA><<<bloques, 256>>>(n, A, B, C); }},
        {"sin leer ninguna", [&] { multiplicar<GLOBAL | COMPARTIDA><<<bloques, 256>>>(n, A, B, C); }},
        {"y sin barreras", [&] { multiplicar<GLOBAL | COMPARTIDA | BARRERAS><<<bloques, 256>>>(n, A, B, C); }},
        {"solo las FFMA", [&] { solo_ffma<false><<<bloques, 256>>>(n, 0.001f, C); }},
        {"y con una constante", [&] { solo_ffma<true><<<bloques, 256>>>(n, 0.001f, C); }},
    };
    for (int vez = 0; vez < 30; vez++)
        for (auto &caso : casos) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            caso.lanzar();
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
            caso.ms = std::min(caso.ms, ms.count());
        }
    std::printf("%-24s %6s %9s\n", "", "ms", "TFLOP/s");
    for (auto &caso : casos)
        std::printf("%-24s %6.1f %9.1f\n", caso.nombre, caso.ms, 2.0 * n * n * n / caso.ms / 1e9);
}
