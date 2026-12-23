#include <algorithm>
#include <chrono>
#include <cstdio>

const int LECTURAS = 4096;

// region: kernel
__constant__ float tabla[1024];

__global__ void leer(float *fin, int distintas) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int mio = threadIdx.x % distintas;
    float suma = 0;
    for (int k = 0; k < LECTURAS; ++k)
        suma += tabla[(k + mio) % 1024];
    fin[i] = suma;
}
// endregion

__global__ void leer_global(const float *tabla, float *fin, int distintas) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    int mio = threadIdx.x % distintas;
    float suma = 0;
    for (int k = 0; k < LECTURAS; ++k)
        suma += tabla[(k + mio) % 1024];
    fin[i] = suma;
}

int main() {
    const int cuantas[] = {1, 2, 4, 8, 16, 32};
    double mejor[2][6];
    std::fill_n(mejor[0], 12, 1e9);
    float *copia, *fin;
    cudaMalloc(&copia, sizeof tabla);
    cudaMemset(copia, 0, sizeof tabla);
    cudaMalloc(&fin, 216 * 256 * sizeof(float));
    for (int vez = 0; vez < 40; ++vez)
        for (int c = 0; c < 6; ++c)
            for (int donde = 0; donde < 2; ++donde) {
                auto antes = std::chrono::steady_clock::now();
                if (donde == 0)
                    leer<<<216, 256>>>(fin, cuantas[c]);
                else
                    leer_global<<<216, 256>>>(copia, fin, cuantas[c]);
                cudaDeviceSynchronize();
                std::chrono::duration<double, std::milli> ms =
                    std::chrono::steady_clock::now() - antes;
                mejor[donde][c] = std::min(mejor[donde][c], ms.count());
            }
    std::printf("direcciones  constante  global\n");
    std::printf("por warp            ms      ms\n");
    for (int c = 0; c < 6; ++c)
        std::printf("%6d %15.2f %7.2f\n", cuantas[c], mejor[0][c], mejor[1][c]);
    cudaFree(copia);
    cudaFree(fin);
}
