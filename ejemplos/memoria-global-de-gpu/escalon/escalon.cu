#include <algorithm>
#include <chrono>
#include <cstdio>

const int HILOS = 256, POR_BLOQUE = 16 << 10;

// region: kernel
// Cada bloque lee sus 16 KiB. Con `vueltas`, los lee otra vez.
__global__ void leer(const float4 *__restrict__ x, float *y, int vueltas) {
    constexpr int CUANTOS = POR_BLOQUE / sizeof(float4);
    float suma = 0;
    for (int v = 0; v < vueltas; ++v)
        for (int i = threadIdx.x; i < CUANTOS; i += HILOS) {
            const float4 q = x[blockIdx.x * CUANTOS + i];
            suma += q.x + q.y + q.z + q.w;
        }
    if (suma == 1.5f) y[0] = suma;
}
// endregion

int main() {
    const int tamanos[] = {1, 4, 8, 16, 24, 28, 32, 36, 40, 48, 64, 128, 256}, CUANTOS = 13;
    float4 *x;
    float *y;
    cudaMalloc(&x, 256 << 20);
    cudaMalloc(&y, sizeof(float));
    cudaMemset(x, 0, 256 << 20);
    double bien[CUANTOS], mal[CUANTOS], nada = 1e9;
    std::fill_n(bien, CUANTOS, 1e9);
    std::fill_n(mal, CUANTOS, 1e9);
    auto cronometrar = [&](double &menor, int mib, int lanzamientos, int vueltas) {
        const int bloques = mib * (1 << 20) / POR_BLOQUE;
        cudaDeviceSynchronize();
        auto antes = std::chrono::steady_clock::now();
        for (int v = 0; v < lanzamientos; ++v) leer<<<bloques, HILOS>>>(x, y, vueltas);
        cudaDeviceSynchronize();
        std::chrono::duration<double> s = std::chrono::steady_clock::now() - antes;
        menor = std::min(menor, s.count());
    };
    const int PASADAS = 32;
    for (int vez = 0; vez < 20; ++vez) {
        for (int t = 0; t < CUANTOS; ++t) {
            cronometrar(bien[t], tamanos[t], PASADAS, 1);  // un lanzamiento por pasada
            cronometrar(mal[t], tamanos[t], 1, PASADAS);   // un lanzamiento, y cada bloque repite lo suyo
        }
        cronometrar(nada, 1, PASADAS, 0);
    }
    std::printf("un lanzamiento que no lee nada: %.1f us\n\n", nada / PASADAS * 1e6);
    std::printf("         GB/s, una pasada     GB/s, cada bloque\n");
    std::printf("  MiB     detras de otra        repite lo suyo\n");
    for (int t = 0; t < CUANTOS; ++t) {
        const double bytes = tamanos[t] * 1048576.0 * PASADAS;
        std::printf("%5d %18.0f %21.0f\n", tamanos[t], bytes / bien[t] / 1e9, bytes / mal[t] / 1e9);
    }
    cudaFree(x);
    cudaFree(y);
}
