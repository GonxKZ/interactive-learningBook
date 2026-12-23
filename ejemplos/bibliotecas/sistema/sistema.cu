// Resolver A·x = b con cuSOLVER.
#include <cmath>
#include <cstdio>
#include <cublas_v2.h>
#include <cusolverDn.h>
#include <random>
#include <vector>
#include "reloj.h"

cusolverDnHandle_t manejador;

// region: resolver
// A se guarda por columnas, y al acabar tiene encima sus dos factores.
template <class T> int resolver(int n, T *A, T *b, bool con_pivote = true) {
    constexpr auto TIPO = sizeof(T) == 4 ? CUDA_R_32F : CUDA_R_64F;
    size_t en_gpu, en_cpu;
    cusolverDnXgetrf_bufferSize(manejador, nullptr, n, n, TIPO, A, n, TIPO,
                                &en_gpu, &en_cpu);
    void *borrador;
    int64_t *pivotes;
    int *info;
    cudaMalloc(&borrador, en_gpu);
    cudaMalloc(&pivotes, n * sizeof *pivotes);
    cudaMalloc(&info, sizeof *info);
    std::vector<char> aqui(en_cpu);

    int64_t *cuales = con_pivote ? pivotes : nullptr;
    // A = L · U
    cusolverDnXgetrf(manejador, nullptr, n, n, TIPO, A, n, cuales, TIPO,
                     borrador, en_gpu, aqui.data(), en_cpu, info);
    int fallo;
    cudaMemcpy(&fallo, info, sizeof fallo, cudaMemcpyDeviceToHost);
    if (fallo == 0)  // primero con L y después con U
        cusolverDnXgetrs(manejador, nullptr, CUBLAS_OP_N, n, 1, TIPO, A, n,
                         cuales, TIPO, b, n, info);
    cudaFree(borrador), cudaFree(pivotes), cudaFree(info);
    return fallo;
}
// endregion

template <class T> T *en_gpu(const std::vector<T> &v) {
    T *p;
    cudaMalloc(&p, v.size() * sizeof(T));
    cudaMemcpy(p, v.data(), v.size() * sizeof(T), cudaMemcpyHostToDevice);
    return p;
}

void pequeno(const char *nombre, std::vector<float> A, std::vector<float> b, bool pivote) {
    float *a = en_gpu(A), *x = en_gpu(b);
    const int info = resolver(2, a, x, pivote);
    cudaMemcpy(b.data(), x, 8, cudaMemcpyDeviceToHost);
    if (info) std::printf("%-22s info = %d\n", nombre, info);
    else std::printf("%-22s x = %.3f, y = %.3f\n", nombre, b[0], b[1]);
    cudaFree(a), cudaFree(x);
}

int main() {
    cusolverDnCreate(&manejador);
    // 0,00000001 x + y = 1    y    x + y = 2. Por columnas.
    pequeno("con pivote", {1e-8f, 1, 1, 1}, {1, 2}, true);
    pequeno("sin pivote", {1e-8f, 1, 1, 1}, {1, 2}, false);
    // x + 2y = 1    y    2x + 4y = 3
    pequeno("sin solucion", {1, 2, 2, 4}, {1, 3}, true);

    const int n = 8192;
    std::vector<double> A(size_t(n) * n), b(n, 0);
    std::mt19937 azar(3);
    std::uniform_real_distribution<double> entre(-1, 1);
    for (double &v : A) v = entre(azar);
    for (int c = 0; c < n; c++)
        for (int f = 0; f < n; f++) b[f] += A[size_t(c) * n + f];  // la solución son todo unos
    const std::vector<float> Af(A.begin(), A.end()), bf(b.begin(), b.end());

    double *a = en_gpu(A), *x = en_gpu(b), *guardada = en_gpu(A), *lado = en_gpu(b);
    float *af = en_gpu(Af), *xf = en_gpu(bf), *guardadaf = en_gpu(Af), *ladof = en_gpu(bf);
    auto error = [&](auto *donde) {
        std::vector<std::remove_pointer_t<decltype(donde)>> sale(n);
        cudaMemcpy(sale.data(), donde, n * sizeof sale[0], cudaMemcpyDeviceToHost);
        double peor = 0;
        for (auto v : sale) peor = std::max(peor, std::fabs(v - 1.0));
        return peor;
    };
    auto reponer = [&] {
        cudaMemcpy(a, guardada, A.size() * 8, cudaMemcpyDeviceToDevice);
        cudaMemcpy(x, lado, n * 8, cudaMemcpyDeviceToDevice);
        cudaMemcpy(af, guardadaf, Af.size() * 4, cudaMemcpyDeviceToDevice);
        cudaMemcpy(xf, ladof, n * 4, cudaMemcpyDeviceToDevice);
    };
    auto mejor = [&](auto trabajo) {
        double ms = 1e30;
        for (int v = 0; v < 4; v++) reponer(), ms = std::min(ms, tarda(trabajo));
        return ms;
    };
    std::printf("\n%d ecuaciones %15s %14s\n", n, "ms", "peor error");
    double ms = mejor([&] { resolver(n, af, xf); });
    std::printf("%-22s %8.0f %14.0e\n", "float", ms, error(xf));
    ms = mejor([&] { resolver(n, a, x); });
    std::printf("%-22s %8.0f %14.0e\n", "double", ms, error(x));

    size_t bytes;
    void *borrador;
    int *pivotes, vueltas, info;
    double *solucion;
    cudaMalloc(&pivotes, n * sizeof *pivotes);
    cudaMalloc(&solucion, n * sizeof *solucion);
    cusolverDnDSgesv_bufferSize(manejador, n, 1, a, n, pivotes, x, n, solucion, n,
                                nullptr, &bytes);
    cudaMalloc(&borrador, bytes);
    ms = mejor([&] {
        // region: mixta
        cusolverDnDSgesv(manejador, n, 1, a, n, pivotes, x, n, solucion, n,
                         borrador, bytes, &vueltas, &info);
        // endregion
    });
    std::printf("%-22s %8.0f %14.0e   (%d vueltas)\n", "float, y se corrige", ms, error(solucion),
                vueltas);
}
