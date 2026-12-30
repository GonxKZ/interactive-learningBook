#include <algorithm>
#include <chrono>
#include <cstdio>

const int HILOS = 256, POR_BLOQUE = 16 << 10;  // cada bloque lee 16 KiB

__device__ float sumar(float q) { return q; }
__device__ float sumar(float4 q) { return q.x + q.y + q.z + q.w; }

template <class V>
__global__ void leer(const V *__restrict__ x, float *y, int vueltas) {
    constexpr int CUANTOS = POR_BLOQUE / sizeof(V);
    float suma = 0;
    for (int v = 0; v < vueltas; ++v)
        for (int i = threadIdx.x; i < CUANTOS; i += HILOS) suma += sumar(x[blockIdx.x * CUANTOS + i]);
    if (suma == 1.5f) y[0] = suma;
}

int main() {
    struct {
        const char *de_donde;
        int bloques, vueltas, veces;
    } const casos[] = {{"la L1", 36 * 6, 2000, 1}, {"la L2, 16 MiB", 1024, 1, 64}, {"la DRAM, 256 MiB", 16384, 1, 4}};
    float *x, *y;
    cudaMalloc(&x, 256 << 20);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, 256 << 20);
    auto lanzar = [&](bool ancha, int bloques, int vueltas) {
        if (ancha)
            leer<<<bloques, HILOS>>>(reinterpret_cast<const float4 *>(x), y, vueltas);
        else
            leer<<<bloques, HILOS>>>(x, y, vueltas);
    };
    std::printf("leer de              GB/s, de 4    GB/s, de 16\n");
    for (auto [de_donde, bloques, vueltas, veces] : casos) {
        double menor[2] = {1e9, 1e9};
        for (int vez = 0; vez < 30; ++vez)
            for (int ancha = 0; ancha < 2; ++ancha) {
                lanzar(ancha, bloques, 1);  // para que los datos estén ya donde toca
                cudaDeviceSynchronize();
                auto antes = std::chrono::steady_clock::now();
                for (int v = 0; v < veces; ++v) lanzar(ancha, bloques, vueltas);
                cudaDeviceSynchronize();
                std::chrono::duration<double> s = std::chrono::steady_clock::now() - antes;
                menor[ancha] = std::min(menor[ancha], s.count());
            }
        const double bytes = double(bloques) * POR_BLOQUE * vueltas * veces;
        std::printf("%-18s %12.0f %14.0f\n", de_donde, bytes / menor[0] / 1e9, bytes / menor[1] / 1e9);
    }
    cudaFree(x);
    cudaFree(y);
}
