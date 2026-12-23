#include <cublas_v2.h>
#include <cuda_fp16.h>

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
#include <vector>

constexpr int N = 4096;
constexpr size_t NUMEROS = size_t(N) * N;

int main() {
    half *A, *B, *C;
    float *C_32;
    for (half **p : {&A, &B, &C}) cudaMalloc(p, NUMEROS * 2);
    cudaMalloc(&C_32, NUMEROS * 4);
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    const float uno = 1, cero = 0;
    const half uno_16 = __float2half(1), cero_16 = __float2half(0);
    std::vector<half> h(NUMEROS);
    std::vector<float> h_32(NUMEROS);
    std::printf("%-14s %12s %18s %18s\n", "A y B, de 0 a", "el mayor", "inf sumando", "inf sumando");
    std::printf("%-14s %12s %18s %18s\n", "", "resultado", "en FP32", "en FP16");
    for (const float hasta : {4.0f, 7.0f, 7.9f, 8.0f, 8.1f}) {
        std::mt19937 azar(1);
        std::uniform_real_distribution<float> entre(0, hasta);
        for (half *p : {A, B}) {
            for (half &x : h) x = __float2half(entre(azar));
            cudaMemcpy(p, h.data(), NUMEROS * 2, cudaMemcpyHostToDevice);
        }
        cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, B, CUDA_R_16F, N, A, CUDA_R_16F, N, &cero, C_32,
                     CUDA_R_32F, N, CUBLAS_COMPUTE_32F, CUBLAS_GEMM_DEFAULT);
        cudaMemcpy(h_32.data(), C_32, NUMEROS * 4, cudaMemcpyDeviceToHost);
        cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno_16, B, CUDA_R_16F, N, A, CUDA_R_16F, N, &cero_16, C,
                     CUDA_R_16F, N, CUBLAS_COMPUTE_16F, CUBLAS_GEMM_DEFAULT);
        cudaMemcpy(h.data(), C, NUMEROS * 2, cudaMemcpyDeviceToHost);
        const auto infinitos = [](auto x) { return std::isinf(static_cast<float>(x)); };
        std::printf("%-14.1f %12.0f %17.1f%% %17.1f%%\n", hasta, *std::max_element(h_32.begin(), h_32.end()),
                    100.0 * std::count_if(h_32.begin(), h_32.end(), infinitos) / NUMEROS,
                    100.0 * std::count_if(h.begin(), h.end(), infinitos) / NUMEROS);
    }
}
