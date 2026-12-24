#include <cub/cub.cuh>
#include <algorithm>
#include "lista.h"

int main() {
    int n = 1 << 24;
    float *lista, *x, *total, s;
    cudaMallocHost(&lista, n * sizeof(float));
    llenar(lista, n);
    cudaMalloc(&x, n * sizeof(float));
    cudaMalloc(&total, sizeof(float));
    size_t hueco;
    void *sitio;
    cub::DeviceReduce::Sum(nullptr, hueco, x, total, n);
    cudaMalloc(&sitio, hueco);
    cudaMemcpy(x, lista, n * sizeof(float), cudaMemcpyHostToDevice);

    // Con eventos, que apuntan la hora en la propia tarjeta.
    cudaEvent_t antes, despues;
    cudaEventCreate(&antes);
    cudaEventCreate(&despues);
    float mejor = 1e30f;
    for (int vez = 0; vez < 200; vez++) {
        cudaEventRecord(antes);
        cub::DeviceReduce::Sum(sitio, hueco, x, total, n);
        cudaEventRecord(despues);
        cudaEventSynchronize(despues);
        float tarda;
        cudaEventElapsedTime(&tarda, antes, despues);
        mejor = std::min(mejor, tarda);
    }
    cudaMemcpy(&s, total, sizeof(float), cudaMemcpyDeviceToHost);
    printf("%-34s %8.2f ms   %.1f\n", "GPU, con la lista ya en ella", mejor, s);

    auto ida_y_vuelta = [&] {
        cudaMemcpy(x, lista, n * sizeof(float), cudaMemcpyHostToDevice);
        cub::DeviceReduce::Sum(sitio, hueco, x, total, n);
        cudaMemcpy(&s, total, sizeof(float), cudaMemcpyDeviceToHost);
        return s;
    };
    MEDIR("GPU, copiando antes la lista", 40, ida_y_vuelta());
}
