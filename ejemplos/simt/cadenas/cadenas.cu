#include <algorithm>
#include <chrono>
#include <cstdio>

const unsigned N = 1u << 26;  // 256 MiB, ocho veces la L2
const int PASOS = 2000;
const int SM = 36;

// Una sola cadena que pasa por los N sitios, a saltos por toda la memoria.
__global__ void preparar(unsigned *siguiente) {
    unsigned i = blockIdx.x * blockDim.x + threadIdx.x;
    for (; i < N; i += gridDim.x * blockDim.x)
        siguiente[i] = (i * 1664525u + 1013904223u) % N;
}

// region: kernel
__global__ void seguir(const unsigned *siguiente, unsigned *fin,
                       unsigned desde) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    unsigned p = (desde + i / 32 * 7919u) % N;
    for (int k = 0; k < PASOS; ++k)
        p = siguiente[p];
    fin[i] = p;
}
// endregion

int main() {
    unsigned *siguiente, *fin;
    cudaMalloc(&siguiente, N * sizeof(unsigned));
    cudaMalloc(&fin, SM * 1536 * sizeof(unsigned));
    preparar<<<SM * 6, 256>>>(siguiente);

    const int cuantos[] = {1, 2, 4, 8, 16, 32, 48};
    double mejor[7];
    std::fill_n(mejor, 7, 1e18);
    unsigned desde = 1;
    for (int vez = 0; vez < 30; ++vez)
        for (int c = 0; c < 7; ++c) {
            int warps = cuantos[c], porBloque = std::min(warps, 16);
            // Otro principio cada vez, para no repetir lo que dejó en la L2
            // la vuelta anterior.
            desde += 15485863u;
            cudaDeviceSynchronize();
            auto antes = std::chrono::steady_clock::now();
            seguir<<<SM * warps / porBloque, 32 * porBloque>>>(
                siguiente, fin, desde);
            cudaDeviceSynchronize();
            std::chrono::duration<double, std::nano> ns =
                std::chrono::steady_clock::now() - antes;
            mejor[c] = std::min(mejor[c], ns.count());
        }

    std::printf("warps    ns por    millones de lecturas\n");
    std::printf("por SM   lectura   por segundo\n");
    for (int c = 0; c < 7; ++c)
        std::printf("%6d %9.0f %13.0f\n", cuantos[c], mejor[c] / PASOS,
                    1e3 * SM * cuantos[c] * PASOS / mejor[c]);
    cudaFree(siguiente);
    cudaFree(fin);
}
