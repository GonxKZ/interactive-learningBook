#include <cooperative_groups.h>
#include <cooperative_groups/reduce.h>
#include <cstdio>

namespace cg = cooperative_groups;

// region: suma
/** Suma lo que trae cada hilo del grupo. Se queda con el total el hilo 0 del grupo. */
template <class Grupo>
__device__ int suma(const Grupo &grupo, int *hoja, int x) {
    int yo = grupo.thread_rank();
    for (int mitad = grupo.size() / 2; mitad > 0; mitad /= 2) {
        hoja[yo] = x;
        grupo.sync();
        if (yo < mitad) x += hoja[yo + mitad];
        grupo.sync();
    }
    return x;
}
// endregion

// region: usos
__global__ void tres_grupos(int *totales) {
    __shared__ int hoja[256];
    auto bloque = cg::this_thread_block();
    auto warp = cg::tiled_partition<32>(bloque);
    auto cuarteto = cg::tiled_partition<4>(warp);
    int yo = bloque.thread_rank();

    int del_bloque = suma(bloque, hoja, yo);
    int del_warp = suma(warp, hoja + yo / 32 * 32, yo);
    int del_cuarteto = suma(cuarteto, hoja + yo / 4 * 4, yo);
    // endregion
    if (yo == 0) totales[0] = del_bloque, totales[1] = del_warp, totales[2] = del_cuarteto;
    int de_golpe = cg::reduce(warp, yo, cg::plus<int>());
    if (yo == 0) totales[3] = de_golpe;
}

int main() {
    int totales[4], *en_gpu;
    cudaMalloc(&en_gpu, sizeof totales);
    tres_grupos<<<1, 256>>>(en_gpu);
    cudaMemcpy(totales, en_gpu, sizeof totales, cudaMemcpyDeviceToHost);
    std::printf("el bloque, de 0 a 255    %6d\n", totales[0]);
    std::printf("el warp, de 0 a 31       %6d\n", totales[1]);
    std::printf("el cuarteto, de 0 a 3    %6d\n", totales[2]);
    std::printf("el warp, con cg::reduce  %6d\n", totales[3]);
}
