#include <cstdio>

// region: saluda
__global__ void saluda() {
    if (threadIdx.x == 0) printf("bloque %d\n", blockIdx.x);
}
// endregion

int main() {
    saluda<<<8, 32>>>();
    cudaDeviceSynchronize();
}
