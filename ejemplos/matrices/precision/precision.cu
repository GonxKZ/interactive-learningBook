#include <cublas_v2.h>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

constexpr int N = 512;
using Matriz = std::vector<float>;

// region: bucle
// El bucle de siempre. K se parte en tramos: cada uno se suma aparte y al final se juntan.
Matriz bucle(const Matriz &A, const Matriz &B, int tramos, bool con_fma) {
    Matriz C(N * N);
    for (int tramo = 0; tramo < tramos; tramo++)
        for (int i = 0; i < N; i++)
            for (int j = 0; j < N; j++) {
                float suma = 0;
                for (int k = N / tramos * tramo; k < N / tramos * (tramo + 1); k++) {
                    float a = A[i * N + k], b = B[k * N + j];
                    suma = con_fma ? std::fma(a, b, suma) : suma + a * b;
                }
                C[i * N + j] += suma;
            }
    return C;
}
// endregion

int main(int cuantos, char **) {
    float *A, *B, *C;
    for (float **p : {&A, &B, &C}) cudaMalloc(p, N * N * sizeof(float));
    cublasHandle_t cublas;
    cublasCreate(&cublas);
    for (bool con_signo : {true, false}) {
        Matriz a(N * N), b(N * N);
        unsigned azar = 1;
        for (Matriz *m : {&a, &b})
            for (float &x : *m) {
                azar = azar * 1664525u + 1013904223u;
                x = (azar >> 9) / 8388608.0f;  // entre 0 y 1
                if (con_signo) x = 2 * x - 1;   // entre -1 y 1
            }
        std::vector<double> exacta(N * N);
        for (int i = 0; i < N; i++)
            for (int k = 0; k < N; k++)
                for (int j = 0; j < N; j++) exacta[i * N + j] += double(a[i * N + k]) * b[k * N + j];

        auto con_cublas = [&](cublasMath_t modo) {
            cudaMemcpy(A, a.data(), N * N * sizeof(float), cudaMemcpyHostToDevice);
            cudaMemcpy(B, b.data(), N * N * sizeof(float), cudaMemcpyHostToDevice);
            const float uno = 1, cero = 0;
            cublasSetMathMode(cublas, modo);
            cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, N, N, N, &uno, B, N, A, N, &cero, C, N);
            Matriz c(N * N);
            cudaMemcpy(c.data(), C, N * N * sizeof(float), cudaMemcpyDeviceToHost);
            return c;
        };
        const Matriz de_cublas = con_cublas(CUBLAS_DEFAULT_MATH);
        auto iguales = [&](const char *nombre, const Matriz &c) {
            size_t cuantos = 0;
            for (size_t i = 0; i < c.size(); i++) cuantos += c[i] == de_cublas[i];
            std::printf("%-28s %6.1f %%\n", nombre, 100.0 * cuantos / c.size());
        };
        auto error = [&](const char *nombre, const Matriz &c) {
            double mayor = 0;
            for (size_t i = 0; i < c.size(); i++) mayor = std::max(mayor, std::abs(c[i] - exacta[i]) / (1 + std::abs(exacta[i])));
            std::printf("  %-26s %8.1e\n", nombre, mayor);
        };
        if (cuantos == 1) {
            std::printf("iguales que en cuBLAS, bit a bit\n");
            iguales("bucle", bucle(a, b, 1, true));
            iguales("bucle, sin FMA", bucle(a, b, 1, false));
            iguales("bucle en dos tramos", bucle(a, b, 2, true));
            iguales("bucle en cuatro tramos", bucle(a, b, 4, true));
            return 0;
        }
        std::printf("numeros entre %s, error relativo mayor\n", con_signo ? "-1 y 1" : "0 y 1");
        error("bucle", bucle(a, b, 1, true));
        error("cuBLAS", de_cublas);
        error("cuBLAS con TF32", con_cublas(CUBLAS_TF32_TENSOR_OP_MATH));
    }
}
