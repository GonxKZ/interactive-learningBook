#include <cub/cub.cuh>
#include <thrust/execution_policy.h>
#include <thrust/reduce.h>
#include <cstdio>
#include <vector>

int main() {
    const int cuantos = 1 << 26;
    std::vector<int> v(cuantos);
    for (int i = 0; i < cuantos; i++) v[i] = i % 10;
    int *datos;
    cudaMalloc(&datos, cuantos * sizeof(int));
    cudaMemcpy(datos, v.data(), cuantos * sizeof(int), cudaMemcpyHostToDevice);

    // region: thrust
    int suma = thrust::reduce(thrust::device, datos, datos + cuantos, 0);
    // endregion
    std::printf("Thrust: %d\n", suma);

    // region: cub
    int *resultado;
    cudaMalloc(&resultado, sizeof(int));
    size_t bytes = 0;
    cub::DeviceReduce::Sum(nullptr, bytes, datos, resultado, cuantos);
    void *hueco;
    cudaMalloc(&hueco, bytes);
    cub::DeviceReduce::Sum(hueco, bytes, datos, resultado, cuantos);
    // endregion
    cudaMemcpy(&suma, resultado, sizeof(int), cudaMemcpyDeviceToHost);
    std::printf("CUB: %d, con %zu bytes de hueco\n", suma, bytes);
}
