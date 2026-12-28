#include <algorithm>
#include <chrono>
#include <cstdio>

const int SM = 36;
const size_t BYTES = size_t(1) << 30;

__device__ float juntar(float v) { return v; }
__device__ float juntar(float4 v) { return v.x + v.y + v.z + v.w; }

// region: kernel
template <class V, int LECTURAS>
__global__ void leer(const V *x, float *y) {
    const size_t hilos = gridDim.x * blockDim.x, cuantos = BYTES / sizeof(V);
    size_t i = blockIdx.x * blockDim.x + threadIdx.x;
    float total = 0;
    while (i + (LECTURAS - 1) * hilos < cuantos) {
        V v[LECTURAS];
        for (int j = 0; j < LECTURAS; j++) v[j] = x[i + j * hilos];
        float suma = 0;
        for (int j = 0; j < LECTURAS; j++) suma += juntar(v[j]);
        total += suma;
        // sin los datos no sabe por dónde seguir
        i += LECTURAS * hilos + (suma == 1.5f);
    }
    if (total == 1.5f) *y = total;
}
// endregion

float *x, *y;

template <class V, int LECTURAS>
double segundos(int warps) {
    const int bloques = warps > 32 ? 2 : 1, hilos = 32 * warps / bloques;
    const V *datos = reinterpret_cast<const V *>(x);
    double menor = 1e9;
    for (int vez = 0; vez < 8; vez++) {
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        leer<V, LECTURAS><<<SM * bloques, hilos>>>(datos, y);
        cudaDeviceSynchronize();
        std::chrono::duration<double> s = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, s.count());
    }
    return menor;
}

int main() {
    cudaMalloc(&x, BYTES);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, BYTES);
    for (int vez = 0; vez < 20; vez++) segundos<float4, 4>(16);
    const int warps[] = {1, 2, 4, 8, 16, 32, 48};
    double tarda[7][4];
    for (auto &fila : tarda) std::fill_n(fila, 4, 1e9);
    for (int vez = 0; vez < 4; vez++)
        for (int f = 0; f < 7; f++) {
            const double estos[] = {segundos<float, 1>(warps[f]), segundos<float4, 1>(warps[f]),
                                    segundos<float4, 4>(warps[f]), segundos<float4, 16>(warps[f])};
            for (int c = 0; c < 4; c++) tarda[f][c] = std::min(tarda[f][c], estos[c]);
        }
    const int por_hilo[] = {4, 16, 64, 256};
    std::printf("warps en   GB/s, y entre parentesis los KiB que hay pedidos a la vez\n");
    std::printf(" cada SM");
    for (int bytes : por_hilo) std::printf("  %4d por hilo", bytes);
    std::printf("\n");
    for (int f = 0; f < 7; f++) {
        std::printf("%8d", warps[f]);
        for (int c = 0; c < 4; c++)
            std::printf("  %5.0f (%5.0f)", BYTES / tarda[f][c] / 1e9, SM * 32. * warps[f] * por_hilo[c] / 1024);
        std::printf("\n");
    }
    std::printf("\nun warp por SM, 4 bytes por hilo: cada lectura tarda %.0f ns\n",
                tarda[0][0] * 1e9 / (BYTES / (SM * 32. * 4)));
}
