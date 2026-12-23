#include <cub/cub.cuh>
#include <cstdio>
#include <cstdlib>
#include <utility>
#include "separar.cu"

int main(int, char **textos) {
    const bool la_ultima_al_reves = std::atoi(textos[1]) == 2;
    const int cuantas = 8;
    const unsigned v[cuantas] = {5, 2, 0, 7, 4, 4, 1, 6};
    unsigned *claves, *salida, leidas[cuantas];
    int *es_cero, *ceros_antes;
    cudaMalloc(&claves, sizeof(v));
    cudaMalloc(&salida, sizeof(v));
    cudaMalloc(&es_cero, (cuantas + 1) * sizeof(int));
    cudaMalloc(&ceros_antes, (cuantas + 1) * sizeof(int));
    cudaMemcpy(claves, v, sizeof(v), cudaMemcpyHostToDevice);
    size_t bytes;
    void *hueco;
    cub::DeviceScan::ExclusiveSum(nullptr, bytes, es_cero, ceros_antes, cuantas + 1);
    cudaMalloc(&hueco, bytes);
    auto ensenar = [&](const char *que) {
        cudaMemcpy(leidas, claves, sizeof(leidas), cudaMemcpyDeviceToHost);
        std::printf("%-22s", que);
        for (unsigned x : leidas) std::printf("  %u%u%u", x >> 2 & 1, x >> 1 & 1, x & 1);
        std::printf("   ");
        for (unsigned x : leidas) std::printf(" %u", x);
        std::printf("\n");
    };
    ensenar("las claves");
    const char *nombres[] = {"por el bit de abajo", "por el de en medio", "por el de arriba"};
    for (int bit = 0; bit < 3; bit++) {
        // region: una-pasada
        marcar_ceros<<<1, 256>>>(claves, es_cero, cuantas, bit);
        cub::DeviceScan::ExclusiveSum(hueco, bytes, es_cero, ceros_antes, cuantas + 1);
        auto kernel = la_ultima_al_reves && bit == 2 ? separar_al_reves : separar;
        kernel<<<1, 256>>>(claves, ceros_antes, salida, cuantas, bit);
        std::swap(claves, salida);
        // endregion
        ensenar(nombres[bit]);
    }
}
