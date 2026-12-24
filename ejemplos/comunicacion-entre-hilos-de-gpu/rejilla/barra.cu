#include "medir.h"
#include <cooperative_groups.h>
#include <cstdio>
#include <cstdlib>
#include <vector>

namespace cg = cooperative_groups;

// region: paso
/** Una barra caliente. Cada trozo pasa a la media de él y sus dos vecinos. */
__device__ void un_paso(const float *antes, float *despues, int i, int trozos) {
    float izquierda = i > 0 ? antes[i - 1] : 0.0f;
    float derecha = i < trozos - 1 ? antes[i + 1] : 0.0f;
    despues[i] = (izquierda + antes[i] + derecha) / 3.0f;
}
// endregion

__global__ void solo_un_paso(const float *antes, float *despues, int trozos) {
    un_paso(antes, despues, blockIdx.x * blockDim.x + threadIdx.x, trozos);
}

// region: todos
__global__ void todos_los_pasos(float *antes, float *despues, int trozos, int pasos) {
    auto rejilla = cg::this_grid();
    int i = rejilla.thread_rank();
    for (int paso = 0; paso < pasos; ++paso) {
        un_paso(antes, despues, i, trozos);
#ifndef SIN_BARRERA
        rejilla.sync();
#endif
        float *otro = antes;
        antes = despues;
        despues = otro;
    }
}
// endregion

int main(int cuantos, char **lista) {
    const int PASOS = 10000;
    int caben, sm;
    cudaDeviceGetAttribute(&sm, cudaDevAttrMultiProcessorCount, 0);
    cudaOccupancyMaxActiveBlocksPerMultiprocessor(&caben, todos_los_pasos, 256, 0);
    std::printf("%d SM, y en cada uno caben %d bloques de 256 hilos: %d\n\n", sm, caben, sm * caben);
    std::printf("bloques   un kernel por paso   con grid.sync()\n");
    for (int cual = 1; cual < cuantos; ++cual) {
        int bloques = std::atoi(lista[cual]);
        int trozos = bloques * 256, pasos = PASOS;
        std::vector<float> barra(trozos, 0.0f), una(trozos), otra(trozos);
        for (int i = trozos / 4; i < trozos / 2; ++i) barra[i] = 100.0f + i % 7;
        float *a, *b;
        cudaMalloc(&a, trozos * 4L);
        cudaMalloc(&b, trozos * 4L);
        auto preparar = [&] { cudaMemcpy(a, barra.data(), trozos * 4L, cudaMemcpyHostToDevice); };
        float por_pasos = 1e9f, juntos = 1e9f;
        for (int vez = 0; vez < 5; ++vez) {
            preparar();
            por_pasos = std::min(por_pasos, una_vez([&] {
                for (int p = 0; p < pasos; p += 2) {
                    solo_un_paso<<<bloques, 256>>>(a, b, trozos);
                    solo_un_paso<<<bloques, 256>>>(b, a, trozos);
                }
            }));
        }
        cudaMemcpy(una.data(), a, trozos * 4L, cudaMemcpyDeviceToHost);
        void *argumentos[] = {&a, &b, &trozos, &pasos};
        cudaError_t error = cudaSuccess;
        for (int vez = 0; vez < 5; ++vez) {
            preparar();
            juntos = std::min(juntos, una_vez([&] {
                error = cudaLaunchCooperativeKernel(todos_los_pasos, bloques, 256, argumentos);
            }));
        }
        std::printf("%7d%15.2f us", bloques, por_pasos * 1000 / PASOS);
        if (error != cudaSuccess) {
            std::printf("     %s\n", cudaGetErrorString(error));
            cudaGetLastError();
            continue;
        }
        cudaMemcpy(otra.data(), a, trozos * 4L, cudaMemcpyDeviceToHost);
        int distintos = 0;
        for (int i = 0; i < trozos; ++i) distintos += una[i] != otra[i];
        std::printf("%16.2f us     %d trozos distintos\n", juntos * 1000 / PASOS, distintos);
    }
}
