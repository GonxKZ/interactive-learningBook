// Lo mismo con float y con double.
#include <cstdio>
#include <cublas_v2.h>
#include "reloj.h"

template <class T> __global__ void calcular(T *y, int vueltas, T a, T b) {
    constexpr int CADENAS = 8;
    T x[CADENAS];
    for (int c = 0; c < CADENAS; c++) x[c] = threadIdx.x + c;
    for (int v = 0; v < vueltas; v += 8)
#pragma unroll
        for (int u = 0; u < 8; u++)
#pragma unroll
            for (int c = 0; c < CADENAS; c++) x[c] = x[c] * a + b;
    T suma = 0;
    for (T uno : x) suma += uno;
    if (suma == T(1.5)) *y = suma;
}

template <class T> double sueltas(int vueltas) {
    T *y;
    cudaMalloc(&y, sizeof(T));
    const double ms = la_mejor([&] { calcular<T><<<36 * 6, 256>>>(y, vueltas, T(0.5), T(0.25)); });
    return 2.0 * 8 * vueltas * 36 * 6 * 256 / ms / 1e6;
}

template <class T> double matrices(cublasHandle_t manejador, int n) {
    T *A, *C;
    cudaMalloc(&A, size_t(n) * n * sizeof(T));
    cudaMalloc(&C, size_t(n) * n * sizeof(T));
    cudaMemset(A, 0, size_t(n) * n * sizeof(T));
    const T uno = 1, cero = 0;
    const double ms = la_mejor(
        [&] {
            if constexpr (sizeof(T) == 4)
                cublasSgemm(manejador, CUBLAS_OP_N, CUBLAS_OP_N, n, n, n, &uno, A, n, A, n, &cero, C, n);
            else
                cublasDgemm(manejador, CUBLAS_OP_N, CUBLAS_OP_N, n, n, n, &uno, A, n, A, n, &cero, C, n);
        },
        5);
    cudaFree(A), cudaFree(C);
    return 2.0 * n * n * n / ms / 1e6;
}

template <class T> double de_paso(cublasHandle_t manejador, int n) {
    T *x, *y;
    cudaMalloc(&x, n * sizeof(T));
    cudaMalloc(&y, n * sizeof(T));
    cudaMemset(x, 0, n * sizeof(T));
    cudaMemset(y, 0, n * sizeof(T));
    const T a = 2;
    const double ms = la_mejor([&] {  // y = a·x + y
        if constexpr (sizeof(T) == 4) cublasSaxpy(manejador, n, &a, x, 1, y, 1);
        else cublasDaxpy(manejador, n, &a, x, 1, y, 1);
    });
    cudaFree(x), cudaFree(y);
    return 2.0 * n / ms / 1e6;
}

int main() {
    cublasHandle_t manejador;
    cublasCreate(&manejador);
    std::printf("%-24s %9s %9s %8s\n", "GFLOP/s", "float", "double", "veces");
    const double f = sueltas<float>(1 << 19), d = sueltas<double>(1 << 13);
    std::printf("%-24s %9.0f %9.0f %8.1f\n", "solo FFMA", f, d, f / d);
    const double mf = matrices<float>(manejador, 4096), md = matrices<double>(manejador, 4096);
    std::printf("%-24s %9.0f %9.0f %8.1f\n", "matrices de 4096", mf, md, mf / md);
    const double vf = de_paso<float>(manejador, 1 << 26), vd = de_paso<double>(manejador, 1 << 26);
    std::printf("%-24s %9.0f %9.0f %8.1f\n", "a*x + y", vf, vd, vf / vd);
}
