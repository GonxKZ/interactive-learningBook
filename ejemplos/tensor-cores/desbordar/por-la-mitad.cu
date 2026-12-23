#include <cublas_v2.h>
#include <cuda_fp16.h>

#include <cmath>
#include <cstdio>
#include <vector>

int main() {
    // region: datos
    // Cada resultado suma 80 000 en la primera mitad de los productos y los resta en la segunda.
    constexpr int M = 256, K = 2048;
    const float x = std::sqrt(80000.0f / (K / 2));
    std::vector<half> a(M * K), b(K * M), c(M * M);
    for (int k = 0; k < K; k++)
        for (int i = 0; i < M; i++) a[k * M + i] = __float2half(k < K / 2 ? x : -x), b[i * K + k] = __float2half(x);
    // endregion
    half *A, *B, *C;
    cudaMalloc(&A, a.size() * sizeof(half));
    cudaMalloc(&B, b.size() * sizeof(half));
    cudaMalloc(&C, c.size() * sizeof(half));
    cudaMemcpy(A, a.data(), a.size() * sizeof(half), cudaMemcpyHostToDevice);
    cudaMemcpy(B, b.data(), b.size() * sizeof(half), cudaMemcpyHostToDevice);
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    auto multiplicar = [&](const char *nombre) {
        const float uno = 1, cero = 0;
        cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, M, M, K, &uno, A, CUDA_R_16F, M, B, CUDA_R_16F, K, &cero, C,
                     CUDA_R_16F, M, CUBLAS_COMPUTE_32F, CUBLAS_GEMM_DEFAULT);
        cudaMemcpy(c.data(), C, c.size() * sizeof(half), cudaMemcpyDeviceToHost);
        int infinitos = 0;
        for (half r : c) infinitos += std::isinf(__half2float(r));
        std::printf("%-34s el primero vale %3g, y hay %5d inf de %d\n", nombre, __half2float(c[0]), infinitos, M * M);
    };
    multiplicar("tal cual");
    // region: modo
    cublasSetMathMode(
        cublas, static_cast<cublasMath_t>(CUBLAS_DEFAULT_MATH | CUBLAS_MATH_DISALLOW_REDUCED_PRECISION_REDUCTION));
    // endregion
    multiplicar("sin juntar las partes en FP16");
}
