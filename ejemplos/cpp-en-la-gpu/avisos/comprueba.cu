#include <cassert>
#include <cstdio>

__global__ void nada() {}

// region: comprueba
__global__ void comprueba(int *x) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    assert(i < 6);
    x[i] = i;
}

int main() {
    int *x;
    cudaMalloc(&x, 6 * sizeof *x);
    comprueba<<<2, 4>>>(x);
    std::printf("al esperar: %s\n", cudaGetErrorString(cudaDeviceSynchronize()));
    std::printf("al pedir memoria: %s\n", cudaGetErrorString(cudaMalloc(&x, 4)));
    nada<<<1, 1>>>();
    std::printf("al lanzar otro kernel: %s\n", cudaGetErrorString(cudaGetLastError()));
}
// endregion
