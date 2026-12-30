#pragma once
#include <cublas_v2.h>
#include <cuda_fp16.h>

// region: softmax
// La softmax de cada fila, escrita encima de los puntos. Un bloque por fila.
__global__ void softmax_por_filas(half *S, int n) {
    __shared__ float de_cada_warp[8];
    half *fila = S + std::size_t(blockIdx.x) * n;
    auto entre_todos = [&](float x, auto elegir) {
        for (int salto = 16; salto > 0; salto /= 2) x = elegir(x, __shfl_xor_sync(~0u, x, salto));
        if (threadIdx.x % 32 == 0) de_cada_warp[threadIdx.x / 32] = x;
        __syncthreads();
        x = de_cada_warp[0];
        for (int w = 1; w < 8; ++w) x = elegir(x, de_cada_warp[w]);
        __syncthreads();
        return x;
    };
    float mayor = -INFINITY, suma = 0;
    for (int j = threadIdx.x; j < n; j += blockDim.x) mayor = fmaxf(mayor, __half2float(fila[j]));
    mayor = entre_todos(mayor, [](float x, float y) { return fmaxf(x, y); });
    for (int j = threadIdx.x; j < n; j += blockDim.x) suma += __expf(__half2float(fila[j]) - mayor);
    suma = entre_todos(suma, [](float x, float y) { return x + y; });
    for (int j = threadIdx.x; j < n; j += blockDim.x) 
        fila[j] = __float2half(__expf(__half2float(fila[j]) - mayor) / suma);
}
// endregion

struct Entera {
    cublasHandle_t cublas;
    const half *Q, *K, *V;
    half *S, *O;
    int n;
    float escala;
    void multiplicar(cublasOperation_t girar_a, int filas, int columnas, int fondo, float alfa, const half *A,
                     const half *B, half *C) const {
        const float cero = 0;
        cublasGemmEx(cublas, girar_a, CUBLAS_OP_N, filas, columnas, fondo, &alfa, A, CUDA_R_16F, 64, B, CUDA_R_16F,
                     fondo, &cero, C, CUDA_R_16F, filas, CUBLAS_COMPUTE_32F, CUBLAS_GEMM_DEFAULT);
    }
    // region: pasos
    void puntos() const { multiplicar(CUBLAS_OP_T, n, n, 64, escala, K, Q, S); }  // S = Q · Kᵀ
    void softmax() const { softmax_por_filas<<<n, 256>>>(S, n); }                 // S = softmax(S)
    void mezclar() const { multiplicar(CUBLAS_OP_N, 64, n, n, 1, V, S, O); }      // O = S · V
    // endregion
};
