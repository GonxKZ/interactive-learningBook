#include <cmath>
#include <cstdio>
#include <cuda/std/bit>
#include <vector>

// region: kernel
/** Deja en *mejor la menor distancia, en los 32 bits altos, y de quién es, en los bajos. */
__global__ void el_mas_cercano(const float *x, const float *y, unsigned long long *mejor) {
    unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    float distancia = x[i] * x[i] + y[i] * y[i];
    unsigned long long arriba = cuda::std::bit_cast<unsigned>(distancia);
    atomicMin(mejor, arriba << 32 | i);
}
// endregion

const int BLOQUES = 1 << 12, HILOS = BLOQUES * 256;

int main() {
    std::vector<float> x(HILOS), y(HILOS);
    unsigned semilla = 1;
    auto al_azar = [&] { return (semilla = semilla * 1664525 + 1013904223) * 0x1p-31f - 1.0f; };
    int bueno = 0;
    for (int i = 0; i < HILOS; ++i) {
        x[i] = al_azar();
        y[i] = al_azar();
        if (x[i] * x[i] + y[i] * y[i] < x[bueno] * x[bueno] + y[bueno] * y[bueno]) bueno = i;
    }
    float *gx, *gy;
    unsigned long long *gm, mejor;
    cudaMalloc(&gx, HILOS * 4L);
    cudaMalloc(&gy, HILOS * 4L);
    cudaMalloc(&gm, 8);
    cudaMemset(gm, 0xff, 8);
    cudaMemcpy(gx, x.data(), HILOS * 4L, cudaMemcpyHostToDevice);
    cudaMemcpy(gy, y.data(), HILOS * 4L, cudaMemcpyHostToDevice);
    el_mas_cercano<<<BLOQUES, 256>>>(gx, gy, gm);
    cudaMemcpy(&mejor, gm, 8, cudaMemcpyDeviceToHost);
    float distancia = std::sqrt(cuda::std::bit_cast<float>(unsigned(mejor >> 32)));
    std::printf("GPU: el punto %u, a %.6f\n", unsigned(mejor), distancia);
    std::printf("CPU: el punto %d, a %.6f\n", bueno, std::sqrt(x[bueno] * x[bueno] + y[bueno] * y[bueno]));
}
