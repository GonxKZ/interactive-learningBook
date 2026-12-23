#include <algorithm>
#include <chrono>
#include <cstdio>
#include <set>

const int N = 1 << 24, HILOS = 256;  // dieciséis millones de lecturas

// region: kernel
__global__ void con_paso(const float *x, float *y, int paso) {
    long long i = blockIdx.x * (long long)HILOS + threadIdx.x;
    y[i] = x[i * paso];
}
// endregion

// region: sectores
// Los trozos de 32 bytes distintos que tocan los 32 carriles del warp `w`.
int sectores(long long w, int paso) {
    std::set<long long> tocados;
    for (int carril = 0; carril < 32; ++carril) tocados.insert((w * 32 + carril) * paso * 4 / 32);
    return int(tocados.size());
}
// endregion

int main() {
    const int pasos[] = {1, 2, 3, 4, 6, 8, 16, 32};
    float *x, *y;
    cudaMalloc(&x, 32ull * N * sizeof(float));
    cudaMalloc(&y, N * sizeof(float));
    cudaMemset(x, 0, 32ull * N * sizeof(float));
    double menor[8];
    std::fill_n(menor, 8, 1e9);
    for (int vez = 0; vez < 40; ++vez)
        for (int p = 0; p < 8; ++p) {
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            con_paso<<<N / HILOS, HILOS>>>(x, y, pasos[p]);
            cudaDeviceSynchronize();
            std::chrono::duration<double> s = std::chrono::steady_clock::now() - antes;
            menor[p] = std::min(menor[p], s.count());
        }
    std::printf("        sectores            GB/s        GB/s que\n");
    std::printf("paso    por warp     ms     pedidos     viajan\n");
    for (int p = 0; p < 8; ++p) {
        double traidos = 0;
        for (int w = 0; w < 1024; ++w) traidos += sectores(w, pasos[p]) / 1024.0;
        const double pedidos = 8.0 * N, viajan = (traidos + 4) * 32 * (N / 32);  // cada warp escribe cuatro sectores
        std::printf("%4d %11.1f %6.2f %11.0f %10.0f\n", pasos[p], traidos, menor[p] * 1e3, pedidos / menor[p] / 1e9,
                    viajan / menor[p] / 1e9);
    }
    cudaFree(x);
    cudaFree(y);
}
