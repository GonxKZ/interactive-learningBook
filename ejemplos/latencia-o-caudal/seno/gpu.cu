#include <algorithm>
#include <chrono>
#include <cstdio>
#include <vector>
#include <cuda_runtime.h>
#include "bucles.h"
#include "seno.h"

// region: kernel
__global__ void senos(const float* x, float* y, int n, int veces) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    float valor = x[i];
    for (int v = 0; v < veces; v++) valor = seno(valor, 10);
    y[i] = valor;
}
// endregion

constexpr int n = 64'000'000;

// El menor tiempo de diez, en milésimas de segundo.
template <class F>
double mide(F f) {
    double mejor = 1e30;
    for (int vez = 0; vez < 10; vez++) {
        auto antes = std::chrono::steady_clock::now();
        f();
        cudaDeviceSynchronize();
        std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
        mejor = std::min(mejor, ms.count());
    }
    return mejor;
}

int main() {
    std::vector<float> x(n), y(n), z(n);
    for (int i = 0; i < n; i++) x[i] = i % 1000 / 1000.0f;
    size_t bytes = n * sizeof(float);
    float *dx, *dy;
    cudaMalloc(&dx, bytes);
    cudaMalloc(&dy, bytes);
    cudaHostRegister(x.data(), bytes, 0);  // fijada, para que las copias vayan lo más deprisa que pueden
    cudaHostRegister(z.data(), bytes, 0);
    cudaMemcpy(dx, x.data(), bytes, cudaMemcpyHostToDevice);
    std::printf("%6s %14s %22s\n", "senos", "el kernel, ms", "con las copias, ms");
    for (int veces : {1, 10, 100}) {
        double kernel = mide([&] { senos<<<n / 256, 256>>>(dx, dy, n, veces); });
        double todo = mide([&] {
            cudaMemcpy(dx, x.data(), bytes, cudaMemcpyHostToDevice);
            senos<<<n / 256, 256>>>(dx, dy, n, veces);
            cudaMemcpy(z.data(), dy, bytes, cudaMemcpyDeviceToHost);
        });
        std::printf("%6d %14.1f %22.1f\n", veces, kernel, todo);
        if (veces == 1) {
            fijo(x.data(), y.data(), n);
            float peor = 0;
            for (int i = 0; i < n; i++) peor = std::max(peor, std::abs(y[i] - z[i]));
            if (peor > 1e-6f) std::printf("la CPU y la GPU no dan lo mismo: %g\n", peor);
        }
    }
}
