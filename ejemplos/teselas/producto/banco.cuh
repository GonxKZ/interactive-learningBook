#pragma once
// Matrices al azar hechas en la propia GPU, un cronómetro y una comparación número a número.
#include <cublas_v2.h>

#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <functional>
#include <vector>

__global__ void al_azar(half *x, size_t cuantos, unsigned semilla) {
    const size_t i = size_t(blockIdx.x) * blockDim.x + threadIdx.x;
    if (i >= cuantos) return;
    unsigned h = unsigned(i) * 2654435761u ^ semilla;
    h = (h ^ h >> 16) * 0x85ebca6bu;
    h = (h ^ h >> 13) * 0xc2b2ae35u;
    x[i] = __float2half(float(h ^ h >> 16) * 0x1p-31f - 1.0f);
}

__global__ void contar_distintos(const float *x, const float *y, size_t cuantos, unsigned *distintos) {
    const size_t i = size_t(blockIdx.x) * blockDim.x + threadIdx.x;
    if (i < cuantos && __float_as_uint(x[i]) != __float_as_uint(y[i])) atomicAdd(distintos, 1u);
}

inline void comprobar(bool bien, const char *que) {
    if (bien) return;
    std::fprintf(stderr, "ha fallado: %s\n", que);
    std::exit(1);
}

struct Banco {
    int n;
    half *A, *B;
    float *C;
    cublasHandle_t cublas;
    cudaEvent_t antes, despues;

    explicit Banco(int lado) : n(lado) {
        const size_t numeros = size_t(n) * n;
        cudaMalloc(&A, 2 * numeros);
        cudaMalloc(&B, 2 * numeros);
        comprobar(cudaMalloc(&C, 4 * numeros) == cudaSuccess, "la memoria de la GPU");
        al_azar<<<(numeros + 255) / 256, 256>>>(A, numeros, 1);
        al_azar<<<(numeros + 255) / 256, 256>>>(B, numeros, 2);
        cublasCreate(&cublas);
        cudaEventCreate(&antes);
        cudaEventCreate(&despues);
    }
    ~Banco() {
        for (void *p : {static_cast<void *>(A), static_cast<void *>(B), static_cast<void *>(C)}) cudaFree(p);
        cublasDestroy(cublas);
        cudaEventDestroy(antes);
        cudaEventDestroy(despues);
    }

    /** cuBLAS guarda por columnas, así que se le pide B por A. */
    void con_cublas(float *C) const {
        const float uno = 1, cero = 0;
        cublasGemmEx(cublas, CUBLAS_OP_N, CUBLAS_OP_N, n, n, n, &uno, B, CUDA_R_16F, n, A, CUDA_R_16F, n, &cero, C,
                     CUDA_R_32F, n, CUBLAS_COMPUTE_32F, CUBLAS_GEMM_DEFAULT);
    }

    float una_vez(const std::function<void()> &trabajo) const {
        cudaEventRecord(antes);
        trabajo();
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        float ms;
        cudaEventElapsedTime(&ms, antes, despues);
        return ms;
    }

    unsigned distintos(const float *otra) const {
        unsigned *cuenta, respuesta;
        cudaMalloc(&cuenta, sizeof *cuenta);
        cudaMemset(cuenta, 0, sizeof *cuenta);
        const size_t numeros = size_t(n) * n;
        contar_distintos<<<(numeros + 255) / 256, 256>>>(C, otra, numeros, cuenta);
        cudaMemcpy(&respuesta, cuenta, sizeof respuesta, cudaMemcpyDeviceToHost);
        cudaFree(cuenta);
        return respuesta;
    }
};

struct Version {
    const char *nombre;
    std::function<void()> lanzar;
    float ms = 1e9f;
};

/** El tiempo más corto de cada versión. Las vueltas se dan de una en una, para que a todas les toque la misma GPU. */
inline void medir(const Banco &banco, std::vector<Version> &versiones, int veces) {
    for (int vez = 0; vez <= veces; vez++)
        for (Version &v : versiones) {
            const float ms = banco.una_vez(v.lanzar);
            if (vez > 0) v.ms = std::min(v.ms, ms);
        }
    comprobar(cudaGetLastError() == cudaSuccess, "un kernel");
}

inline double teraflops(double n, double ms) { return 2e-9 * n * n * n / ms; }
