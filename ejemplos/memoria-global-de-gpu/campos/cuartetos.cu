#include <algorithm>
#include <chrono>
#include <cstdio>

const int N = 1 << 24, HILOS = 256;

// Dos vectores de `float4`. En uno van la posición y la masa, y en el otro la velocidad y la carga.
template <int CAMPOS>
__global__ void leer(const float4 *posicion, const float4 *velocidad, float *sale) {
    int i = blockIdx.x * HILOS + threadIdx.x;
    if constexpr (CAMPOS == 1) sale[i] = posicion[i].x;
    if constexpr (CAMPOS == 3) sale[i] = posicion[i].x + posicion[i].y + posicion[i].z;
    if constexpr (CAMPOS == 8) {
        const float4 p = posicion[i], v = velocidad[i];
        sale[i] = p.x + p.y + p.z + p.w + v.x + v.y + v.z + v.w;
    }
}

int main() {
    float4 *posicion, *velocidad;
    float *sale;
    cudaMalloc(&posicion, N * sizeof(float4));
    cudaMalloc(&velocidad, N * sizeof(float4));
    cudaMalloc(&sale, N * sizeof(float));
    cudaMemset(posicion, 0, N * sizeof(float4));
    cudaMemset(velocidad, 0, N * sizeof(float4));
    double menor[3] = {1e9, 1e9, 1e9};
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 3; ++c) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            (c == 0 ? leer<1> : c == 1 ? leer<3> : leer<8>)<<<N / HILOS, HILOS>>>(posicion, velocidad, sale);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
            menor[c] = std::min(menor[c], ms.count());
        }
    std::printf("campos   ms, en dos\nleidos      float4\n");
    const int campos[] = {1, 3, 8};
    for (int c = 0; c < 3; ++c) std::printf("%6d %11.2f\n", campos[c], menor[c]);
    cudaFree(posicion);
    cudaFree(velocidad);
    cudaFree(sale);
}
