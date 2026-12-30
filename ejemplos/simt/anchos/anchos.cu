#include <algorithm>
#include <chrono>
#include <cstdio>

const int VUELTAS = 100000;

// region: caminos
__device__ float sube(float x) {
#pragma unroll 1
    for (int k = 0; k < VUELTAS; ++k)
        x = x * 1.0001f + 0.5f;
    return x;
}

__device__ float baja(float x) {
#pragma unroll 1
    for (int k = 0; k < VUELTAS; ++k)
        x = x * 0.9999f - 0.5f;
    return x;
}
// endregion

// region: kernel
__global__ void por_grupos(float *v, int ancho) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i / ancho % 2 == 0)
        v[i] = sube(v[i]);
    else
        v[i] = baja(v[i]);
}
// endregion

double tarda(float *v, int ancho) {
    auto antes = std::chrono::steady_clock::now();
    por_grupos<<<216, 256>>>(v, ancho);
    cudaDeviceSynchronize();
    std::chrono::duration<double, std::milli> ms =
        std::chrono::steady_clock::now() - antes;
    return ms.count();
}

int main() {
    const int anchos[] = {1, 2, 4, 8, 16, 32, 64, 128};
    double mejor[8];
    std::fill_n(mejor, 8, 1e9);
    float *v;
    cudaMalloc(&v, 216 * 256 * sizeof(float));
    cudaMemset(v, 0, 216 * 256 * sizeof(float));
    // Se da la vuelta a todos los anchos cuarenta veces, para que un
    // cambio del reloj de la GPU no le toque siempre al mismo.
    for (int vez = 0; vez < 40; ++vez)
        for (int a = 0; a < 8; ++a)
            mejor[a] = std::min(mejor[a], tarda(v, anchos[a]));
    int mitad = 0;
    for (int a = 0; a < 8; ++a) {
        std::printf("ancho %3d: %.2f ms\n", anchos[a], mejor[a]);
        if (mitad == 0 && mejor[a] < 0.55 * mejor[0]) mitad = anchos[a];
    }
    std::printf("tarda la mitad desde ancho %d\n", mitad);
    cudaFree(v);
}
