#include <algorithm>
#include <chrono>
#include <cstdio>

const int HILOS = 256, WARPS = 1 << 21;  // cada warp lee 128 bytes, 256 MiB en total

// region: kernels
// Todos seguidos. El warp de al lado sigue donde lo deja este.
__global__ void seguidos(const float *x, float *y, int corrido) {
    int i = blockIdx.x * HILOS + threadIdx.x;
    float suma = x[i + corrido];
    if (suma == 1.5f) y[0] = suma;
}

// Lo mismo, con los trozos de 128 bytes repartidos por toda la memoria.
__global__ void salteados(const float *x, float *y, int corrido) {
    unsigned warp = blockIdx.x * (HILOS / 32) + threadIdx.x / 32;
    unsigned trozo = warp * 1540483477u % WARPS;  // da todos los trozos, sin repetir ninguno
    float suma = x[trozo * 32 + threadIdx.x % 32 + corrido];
    if (suma == 1.5f) y[0] = suma;
}
// endregion

int main() {
    const int corridos[] = {0, 1, 4, 8, 12, 16};
    float *x, *y;
    cudaMalloc(&x, WARPS * 128ull + 128);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, WARPS * 128ull + 128);
    std::printf("cudaMalloc da una direccion que es multiplo de %d\n\n",
                1 << std::min(20, __builtin_ctzll(reinterpret_cast<unsigned long long>(x))));
    double menor[2][6];
    std::fill_n(menor[0], 12, 1e9);
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 6; ++c)
            for (int k = 0; k < 2; ++k) {
                cudaDeviceSynchronize();
                auto antes = std::chrono::steady_clock::now();
                (k ? salteados : seguidos)<<<WARPS / (HILOS / 32), HILOS>>>(x, y, corridos[c]);
                cudaDeviceSynchronize();
                std::chrono::duration<double, std::milli> ms = std::chrono::steady_clock::now() - antes;
                menor[k][c] = std::min(menor[k][c], ms.count());
            }
    std::printf("bytes      sectores    ms, warps    ms, warps\n");
    std::printf("corridos   por warp     seguidos   salteados\n");
    for (int c = 0; c < 6; ++c)
        std::printf("%8d %10d %12.2f %11.2f\n", corridos[c] * 4, corridos[c] % 8 == 0 ? 4 : 5, menor[0][c], menor[1][c]);
    cudaFree(x);
    cudaFree(y);
}
