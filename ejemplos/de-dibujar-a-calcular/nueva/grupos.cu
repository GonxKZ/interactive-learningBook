#include <cooperative_groups.h>
#include <cstdio>

__global__ void saluda() {
    auto grupo = cooperative_groups::this_cluster();
    printf("bloque %d de un grupo de %d\n", grupo.block_rank(), grupo.dim_blocks().x);
}

int main() {
    saluda<<<1, 1>>>();
    printf("al lanzarlo: %s\n", cudaGetErrorName(cudaGetLastError()));
    cudaDeviceSynchronize();
}
