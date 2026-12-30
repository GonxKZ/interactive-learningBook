#include <cub/cub.cuh>
#include <cstdio>

// region: kernel
__global__ void desplegar(const int *valores, const int *veces, const int *desde, int *salida, int cuantos) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= cuantos) return;
    for (int k = 0; k < veces[i]; k++) salida[desde[i] + k] = valores[i];
}
// endregion

int main() {
    const int cuantos = 4, v[cuantos] = {7, 2, 9, 5}, n[cuantos] = {3, 1, 0, 4};
    int *valores, *veces, *desde, *salida, hasta[2], leida[64];
    for (int **p : {&valores, &veces, &desde}) cudaMalloc(p, sizeof(v));
    cudaMemcpy(valores, v, sizeof(v), cudaMemcpyHostToDevice);
    cudaMemcpy(veces, n, sizeof(n), cudaMemcpyHostToDevice);
    size_t bytes;
    void *hueco;
    cub::DeviceScan::ExclusiveSum(nullptr, bytes, veces, desde, cuantos);
    cudaMalloc(&hueco, bytes);
    // region: lanzar
    cub::DeviceScan::ExclusiveSum(hueco, bytes, veces, desde, cuantos);
    cudaMemcpy(&hasta[0], desde + cuantos - 1, sizeof(int), cudaMemcpyDeviceToHost);
    cudaMemcpy(&hasta[1], veces + cuantos - 1, sizeof(int), cudaMemcpyDeviceToHost);
    const int total = hasta[0] + hasta[1];
    cudaMalloc(&salida, total * sizeof(int));
    desplegar<<<1, 256>>>(valores, veces, desde, salida, cuantos);
    // endregion
    cudaMemcpy(leida, salida, total * sizeof(int), cudaMemcpyDeviceToHost);
    std::printf("%d numeros:", total);
    for (int i = 0; i < total; i++) std::printf(" %d", leida[i]);
    std::printf("\n");
}
