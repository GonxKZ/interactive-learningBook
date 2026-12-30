#include <cublas_v2.h>
#include <cuda_fp16.h>
#include <nvml.h>

#include <algorithm>
#include <chrono>
#include <cstdio>
#include <functional>
#include <random>
#include <vector>

constexpr int N = 4096, VUELTAS = 7;
constexpr size_t NUMEROS = size_t(N) * N;
using reloj = std::chrono::steady_clock;

nvmlDevice_t gpu;

// region: gastar
double julios_hasta_ahora() {  // los cuenta la GPU desde que se cargó el controlador
    unsigned long long milesimas = 0;
    nvmlDeviceGetTotalEnergyConsumption(gpu, &milesimas);
    return milesimas / 1000.0;
}

void repetir(double segundos, const std::function<void()> &multiplicar, int *veces) {
    const auto fin = reloj::now() + std::chrono::duration<double>(segundos);
    for (*veces = 0; reloj::now() < fin; *veces += 8) {
        for (int i = 0; i < 8; i++) multiplicar();
        cudaDeviceSynchronize();
    }
}
// endregion

int main() {
    nvmlInit_v2();
    nvmlDeviceGetHandleByIndex_v2(0, &gpu);
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(-1, 1);
    std::vector<half> h(NUMEROS);
    std::vector<float> f(NUMEROS);
    for (size_t i = 0; i < NUMEROS; i++) h[i] = __float2half(entre(azar)), f[i] = __half2float(h[i]);
    float *A, *C;
    half *A_16;
    cudaMalloc(&A, NUMEROS * 4);
    cudaMalloc(&C, NUMEROS * 4);
    cudaMalloc(&A_16, NUMEROS * 2);
    cudaMemcpy(A, f.data(), NUMEROS * 4, cudaMemcpyHostToDevice);
    cudaMemcpy(A_16, h.data(), NUMEROS * 2, cudaMemcpyHostToDevice);
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;
    const half uno_16 = __float2half(1), cero_16 = __float2half(0);
    auto en_float = [&](cublasComputeType_t calculo) {
        cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, A, CUDA_R_32F, N, A, CUDA_R_32F, N, &cero, C,
                     CUDA_R_32F, N, calculo, CUBLAS_GEMM_DEFAULT);
    };
    struct Caso {
        const char *nombre;
        std::function<void()> multiplicar;
        std::vector<double> julios = {}, vatios = {};
    };
    Caso casos[] = {{"FP32", [&] { en_float(CUBLAS_COMPUTE_32F); }},
                    {"TF32, suma en FP32", [&] { en_float(CUBLAS_COMPUTE_32F_FAST_TF32); }},
                    {"FP16, suma en FP32", [&] {
                         cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, A_16, CUDA_R_16F, N, A_16,
                                      CUDA_R_16F, N, &cero, C, CUDA_R_32F, N, CUBLAS_COMPUTE_32F, CUBLAS_GEMM_DEFAULT);
                     }},
                    {"FP16, suma en FP16", [&] {
                         cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno_16, A_16, CUDA_R_16F, N, A_16,
                                      CUDA_R_16F, N, &cero_16, C, CUDA_R_16F, N, CUBLAS_COMPUTE_16F, CUBLAS_GEMM_DEFAULT);
                     }}};
    for (int vuelta = 0; vuelta < VUELTAS; vuelta++)
        for (Caso &caso : casos) {
            int veces;
            repetir(2.5, caso.multiplicar, &veces);  // que el contador se olvide del caso anterior
            const double antes = julios_hasta_ahora();
            const auto empieza = reloj::now();
            repetir(4, caso.multiplicar, &veces);
            const double gastados = julios_hasta_ahora() - antes;
            caso.julios.push_back(gastados / veces);
            caso.vatios.push_back(gastados / std::chrono::duration<double>(reloj::now() - empieza).count());
        }
    std::printf("%-20s %22s %10s %22s\n", "", "julios (min. y max.)", "vatios", "pJ por operación");
    for (Caso &c : casos) {
        for (auto *v : {&c.julios, &c.vatios}) std::sort(v->begin(), v->end());
        const double medio = c.julios[VUELTAS / 2];
        std::printf("%-20s %6.2f (%.2f y %.2f) %10.0f %18.1f\n", c.nombre, medio, c.julios.front(), c.julios.back(),
                    c.vatios[VUELTAS / 2], medio / (2.0 * N * NUMEROS) * 1e12);
    }
}
